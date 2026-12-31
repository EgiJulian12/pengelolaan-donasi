// FR-POS-01 — pengelolaan data Bencana & Wilayah terdampak.
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { configGuard } from "@/lib/spl/guards";
import { requireAuth } from "@/lib/auth";
import { resolvePoskoScope } from "@/lib/spl/scope";
import { handleZodError, jsonError } from "@/lib/api-response";

const WilayahInputSchema = z.object({
  namaWilayah: z.string().min(2),
  kecamatan: z.string().min(2),
  kabupatenKota: z.string().min(2),
  provinsi: z.string().min(2),
  kondisiAksesJalan: z.string().min(2),
});

const CreateDisasterSchema = z
  .object({
    namaKejadian: z.string().min(3),
    jenisBencana: z.string().min(2),
    tanggalMulai: z.string().min(1),
    tingkatKeparahan: z.string().min(2),
    wilayah: WilayahInputSchema.optional(),
    namaWilayah: z.string().min(2).optional(),
    kecamatan: z.string().min(2).optional(),
    kabupatenKota: z.string().min(2).optional(),
    provinsi: z.string().min(2).optional(),
    kondisiAksesJalan: z.string().min(2).optional(),
  })
  .transform((data, ctx) => {
    const w = data.wilayah ?? {
      namaWilayah: data.namaWilayah,
      kecamatan: data.kecamatan,
      kabupatenKota: data.kabupatenKota,
      provinsi: data.provinsi,
      kondisiAksesJalan: data.kondisiAksesJalan,
    };
    const parsedWilayah = WilayahInputSchema.safeParse(w);
    if (!parsedWilayah.success) {
      for (const issue of parsedWilayah.error.issues) {
        ctx.addIssue(issue);
      }
      return z.NEVER;
    }
    return {
      namaKejadian: data.namaKejadian,
      jenisBencana: data.jenisBencana,
      tanggalMulai: data.tanggalMulai,
      tingkatKeparahan: data.tingkatKeparahan,
      wilayah: parsedWilayah.data,
    };
  });

const PatchDisasterSchema = z.object({
  id: z.string().min(1),
  namaKejadian: z.string().min(3).optional(),
  jenisBencana: z.string().min(2).optional(),
  tingkatKeparahan: z.string().min(2).optional(),
  wilayahId: z.string().optional(),
  kondisiAksesJalan: z.string().min(2).optional(),
});

export async function GET() {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  // FR-POS-02: pada mode Posko Tunggal, daftar posko di dalam bencana hanya
  // memperlihatkan posko utama (bukan posko lain yang kebetulan ada di database).
  const scope = await resolvePoskoScope();
  if (!scope.ok) return scope.response;

  const disasters = await prisma.bencana.findMany({
    orderBy: { tanggalMulai: "desc" },
    include: {
      wilayah: {
        include: { wilayah: true },
      },
      posko: {
        where: scope.poskoId ? { id: scope.poskoId } : undefined,
        select: { id: true, namaPosko: true, statusOperasional: true },
      },
    },
  });

  return NextResponse.json({ disasters });
}

export async function POST(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = CreateDisasterSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const d = parsed.data;
    const disaster = await prisma.$transaction(async (tx) => {
      const bencana = await tx.bencana.create({
        data: {
          namaKejadian: d.namaKejadian,
          jenisBencana: d.jenisBencana,
          tanggalMulai: new Date(d.tanggalMulai),
          tingkatKeparahan: d.tingkatKeparahan,
        },
      });
      const wilayah = await tx.wilayah.create({
        data: {
          namaWilayah: d.wilayah.namaWilayah,
          kecamatan: d.wilayah.kecamatan,
          kabupatenKota: d.wilayah.kabupatenKota,
          provinsi: d.wilayah.provinsi,
          kondisiAksesJalan: d.wilayah.kondisiAksesJalan,
        },
      });
      await tx.bencanaWilayah.create({
        data: { bencanaId: bencana.id, wilayahId: wilayah.id },
      });
      return bencana;
    });

    return NextResponse.json({ disaster }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/disasters]", err);
    return jsonError("INTERNAL_ERROR", "Gagal menambahkan data bencana.", 500);
  }
}

export async function PATCH(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = PatchDisasterSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const d = parsed.data;
    const existing = await prisma.bencana.findUnique({ where: { id: d.id } });
    if (!existing) return jsonError("NOT_FOUND", "Data bencana tidak ditemukan.", 404);

    const updated = await prisma.$transaction(async (tx) => {
      const b = await tx.bencana.update({
        where: { id: d.id },
        data: {
          ...(d.namaKejadian ? { namaKejadian: d.namaKejadian } : {}),
          ...(d.jenisBencana ? { jenisBencana: d.jenisBencana } : {}),
          ...(d.tingkatKeparahan ? { tingkatKeparahan: d.tingkatKeparahan } : {}),
        },
      });
      if (d.wilayahId && d.kondisiAksesJalan) {
        await tx.wilayah.update({
          where: { id: d.wilayahId },
          data: { kondisiAksesJalan: d.kondisiAksesJalan },
        });
      }
      return b;
    });

    return NextResponse.json({ disaster: updated });
  } catch (err) {
    console.error("[PATCH /api/disasters]", err);
    return jsonError("INTERNAL_ERROR", "Gagal memperbarui data bencana.", 500);
  }
}
