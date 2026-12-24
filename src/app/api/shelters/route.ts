import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { configGuard } from "@/lib/spl/guards";
import { requireAuth } from "@/lib/auth";
import { getPrimaryPoskoId, resolvePoskoScope, validatePoskoScope } from "@/lib/spl/scope";
import { handleZodError, jsonError } from "@/lib/api-response";

const CreateShelterSchema = z.object({
  namaPosko: z.string().min(2),
  alamatLokasi: z.string().min(3),
  kapasitasTampung: z.number().int().positive(),
  namaBank: z.string().optional(),
  nomorRekening: z.string().optional(),
  namaPemilikRekening: z.string().optional(),
  bencanaId: z.string().min(1),
  wilayahId: z.string().min(1),
});

const PatchShelterSchema = z.object({
  id: z.string().min(1),
  statusOperasional: z.enum(["AKTIF", "PENUH", "TUTUP"]).optional(),
  kapasitasTampung: z.number().int().positive().optional(),
  namaPosko: z.string().min(2).optional(),
  alamatLokasi: z.string().min(3).optional(),
  namaBank: z.string().nullable().optional(),
  nomorRekening: z.string().nullable().optional(),
  namaPemilikRekening: z.string().nullable().optional(),
});

export async function GET(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const requestedPoskoId = request.nextUrl.searchParams.get("poskoId");
  const scope = await resolvePoskoScope(requestedPoskoId);
  if (!scope.ok) return scope.response;

  const shelters = await prisma.posko.findMany({
    where: scope.poskoId ? { id: scope.poskoId } : undefined,
    orderBy: [{ tanggalDidirikan: "asc" }, { createdAt: "asc" }],
    include: {
      bencana: {
        select: { id: true, namaKejadian: true, jenisBencana: true, tingkatKeparahan: true },
      },
      wilayah: {
        select: { id: true, namaWilayah: true, kabupatenKota: true, kondisiAksesJalan: true },
      },
      _count: {
        select: { pengungsi: true, stok: true, donasi: true },
      },
    },
  });

  return NextResponse.json({ shelters });
}

export async function POST(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA"]);
  if (!auth.ok) return auth.response;

  try {
    if (guard.config.features.shelterScale === "SINGLE") {
      const existingPrimary = await getPrimaryPoskoId();
      if (existingPrimary) {
        return jsonError(
          "SHELTER_SCOPE_VIOLATION",
          "Mode Posko Tunggal tidak mengizinkan penambahan posko baru.",
          409
        );
      }
    }

    const body = await request.json();
    const parsed = CreateShelterSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const shelter = await prisma.posko.create({
      data: parsed.data,
    });

    return NextResponse.json({ shelter }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/shelters]", err);
    return jsonError("INTERNAL_ERROR", "Gagal menambahkan posko.", 500);
  }
}

export async function PATCH(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = PatchShelterSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const scope = await validatePoskoScope(parsed.data.id);
    if (!scope.ok) return scope.response;

    const existing = await prisma.posko.findUnique({ where: { id: parsed.data.id } });
    if (!existing) return jsonError("NOT_FOUND", "Posko tidak ditemukan.", 404);

    const shelter = await prisma.posko.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.statusOperasional ? { statusOperasional: parsed.data.statusOperasional } : {}),
        ...(parsed.data.kapasitasTampung ? { kapasitasTampung: parsed.data.kapasitasTampung } : {}),
        ...(parsed.data.namaPosko ? { namaPosko: parsed.data.namaPosko } : {}),
        ...(parsed.data.alamatLokasi ? { alamatLokasi: parsed.data.alamatLokasi } : {}),
        ...(parsed.data.namaBank !== undefined
          ? { namaBank: parsed.data.namaBank?.trim() || null }
          : {}),
        ...(parsed.data.nomorRekening !== undefined
          ? { nomorRekening: parsed.data.nomorRekening?.trim() || null }
          : {}),
        ...(parsed.data.namaPemilikRekening !== undefined
          ? { namaPemilikRekening: parsed.data.namaPemilikRekening?.trim() || null }
          : {}),
      },
    });

    return NextResponse.json({ shelter });
  } catch (err) {
    console.error("[PATCH /api/shelters]", err);
    return jsonError("INTERNAL_ERROR", "Gagal memperbarui posko.", 500);
  }
}
