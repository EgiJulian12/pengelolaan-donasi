// FR-REF-01 & FR-REF-03 — pendataan pengungsi dan prioritas kelompok rentan.
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { KelompokRentan, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { configGuard } from "@/lib/spl/guards";
import { requireAuth } from "@/lib/auth";
import { resolvePoskoScope, validatePoskoScope } from "@/lib/spl/scope";
import { handleZodError, jsonError } from "@/lib/api-response";

const KelompokRentanEnum = z.enum([
  "TIDAK_ADA",
  "BALITA",
  "LANSIA",
  "IBU_HAMIL",
  "DISABILITAS",
  "SAKIT_KRONIS",
]);

const CreateRefugeeSchema = z.object({
  namaLengkap: z.string().min(2),
  nomorIdentitas: z.string().min(4),
  usia: z.number().int().min(0).max(130),
  jenisKelamin: z.string().min(1),
  kelompokRentan: KelompokRentanEnum.optional(),
  kondisiKesehatan: z.string().min(1),
  poskoId: z.string().min(1),
});

const PatchRefugeeSchema = CreateRefugeeSchema.partial().extend({
  id: z.string().min(1),
});

export async function GET(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA", "RELAWAN"]);
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const scope = await resolvePoskoScope(sp.get("poskoId"));
  if (!scope.ok) return scope.response;

  const q = sp.get("q")?.trim();
  const kelompokRentan = sp.get("kelompokRentan") as KelompokRentan | null;
  const onlyRentan = sp.get("rentan") === "true";

  const where: Prisma.PengungsiWhereInput = {
    ...(scope.poskoId ? { poskoId: scope.poskoId } : {}),
    ...(q
      ? {
          OR: [
            { namaLengkap: { contains: q, mode: "insensitive" } },
            { nomorIdentitas: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(kelompokRentan ? { kelompokRentan } : {}),
    ...(onlyRentan ? { kelompokRentan: { not: "TIDAK_ADA" } } : {}),
  };

  const refugees = await prisma.pengungsi.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      posko: { select: { id: true, namaPosko: true } },
    },
  });

  return NextResponse.json({ refugees });
}

export async function POST(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA", "RELAWAN"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = CreateRefugeeSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const scope = await validatePoskoScope(parsed.data.poskoId);
    if (!scope.ok) return scope.response;

    const vulnerableEnabled = guard.config.features.vulnerablePriority;
    const refugee = await prisma.pengungsi.create({
      data: {
        namaLengkap: parsed.data.namaLengkap,
        nomorIdentitas: parsed.data.nomorIdentitas,
        usia: parsed.data.usia,
        jenisKelamin: parsed.data.jenisKelamin,
        kelompokRentan: vulnerableEnabled ? (parsed.data.kelompokRentan ?? "TIDAK_ADA") : "TIDAK_ADA",
        kondisiKesehatan: parsed.data.kondisiKesehatan,
        poskoId: scope.poskoId!,
      },
    });

    return NextResponse.json({ refugee }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/refugees]", err);
    return jsonError("INTERNAL_ERROR", "Gagal menambahkan data pengungsi.", 500);
  }
}

export async function PATCH(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA", "RELAWAN"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = PatchRefugeeSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const existing = await prisma.pengungsi.findUnique({ where: { id: parsed.data.id } });
    if (!existing) return jsonError("NOT_FOUND", "Data pengungsi tidak ditemukan.", 404);

    if (parsed.data.poskoId) {
      const scope = await validatePoskoScope(parsed.data.poskoId);
      if (!scope.ok) return scope.response;
    }

    const vulnerableEnabled = guard.config.features.vulnerablePriority;
    const refugee = await prisma.pengungsi.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.namaLengkap !== undefined ? { namaLengkap: parsed.data.namaLengkap } : {}),
        ...(parsed.data.nomorIdentitas !== undefined
          ? { nomorIdentitas: parsed.data.nomorIdentitas }
          : {}),
        ...(parsed.data.usia !== undefined ? { usia: parsed.data.usia } : {}),
        ...(parsed.data.jenisKelamin !== undefined ? { jenisKelamin: parsed.data.jenisKelamin } : {}),
        ...(vulnerableEnabled && parsed.data.kelompokRentan !== undefined
          ? { kelompokRentan: parsed.data.kelompokRentan }
          : {}),
        ...(parsed.data.kondisiKesehatan !== undefined
          ? { kondisiKesehatan: parsed.data.kondisiKesehatan }
          : {}),
        ...(parsed.data.poskoId !== undefined ? { poskoId: parsed.data.poskoId } : {}),
      },
    });

    return NextResponse.json({ refugee });
  } catch (err) {
    console.error("[PATCH /api/refugees]", err);
    return jsonError("INTERNAL_ERROR", "Gagal memperbarui data pengungsi.", 500);
  }
}
