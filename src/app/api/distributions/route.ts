// FR-DST-01 & FR-DST-02 — distribusi bantuan ke pengungsi dan tanda tangan digital penerima.
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { configGuard } from "@/lib/spl/guards";
import { requireAuth } from "@/lib/auth";
import { resolvePoskoScope, validatePoskoScope } from "@/lib/spl/scope";
import { handleZodError, jsonError } from "@/lib/api-response";

const CreateDistributionSchema = z.object({
  stokId: z.string().min(1),
  pengungsiId: z.string().min(1),
  jumlahDisalurkan: z.number().int().positive(),
  keteranganPenyaluran: z.string().optional(),
  tandaTanganAtauParafPenerima: z.string().optional(),
});

export async function GET(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA", "RELAWAN"]);
  if (!auth.ok) return auth.response;

  const scope = await resolvePoskoScope(request.nextUrl.searchParams.get("poskoId"));
  if (!scope.ok) return scope.response;

  const distributions = await prisma.distribusi.findMany({
    where: scope.poskoId ? { stok: { poskoId: scope.poskoId } } : undefined,
    orderBy: { tanggalWaktuDistribusi: "desc" },
    include: {
      stok: {
        include: {
          barangLogistik: { select: { namaBarang: true, satuanDasar: true } },
          posko: { select: { id: true, namaPosko: true } },
        },
      },
      pengungsi: { select: { id: true, namaLengkap: true, kelompokRentan: true } },
      petugas: { select: { namaLengkap: true } },
    },
  });

  return NextResponse.json({ distributions });
}

export async function POST(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA", "RELAWAN"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = CreateDistributionSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const { stokId, pengungsiId, jumlahDisalurkan, keteranganPenyaluran, tandaTanganAtauParafPenerima } =
      parsed.data;

    const sigEnabled = guard.config.features.digitalSignature;
    let signatureToSave: string | null = null;
    if (sigEnabled && tandaTanganAtauParafPenerima) {
      if (!tandaTanganAtauParafPenerima.startsWith("data:image/")) {
        return jsonError(
          "VALIDATION_ERROR",
          "Format tanda tangan digital harus berupa data URL gambar (data:image/...).",
          400
        );
      }
      signatureToSave = tandaTanganAtauParafPenerima;
    }

    const result = await prisma.$transaction(async (tx) => {
      const [stok, pengungsi] = await Promise.all([
        tx.stok.findUnique({ where: { id: stokId } }),
        tx.pengungsi.findUnique({ where: { id: pengungsiId } }),
      ]);

      if (!stok || !pengungsi) {
        return { error: jsonError("NOT_FOUND", "Stok atau pengungsi tidak ditemukan.", 404) };
      }

      const scope = await validatePoskoScope(stok.poskoId);
      if (!scope.ok) return { error: scope.response };

      if (stok.poskoId !== pengungsi.poskoId) {
        return {
          error: jsonError(
            "CROSS_SHELTER_DISTRIBUTION",
            "Pengungsi penerima harus terdaftar di posko yang sama dengan asal stok.",
            409
          ),
        };
      }

      if (stok.jumlahTersedia < jumlahDisalurkan) {
        return {
          error: jsonError(
            "INSUFFICIENT_STOCK",
            "Stok barang tidak mencukupi untuk distribusi ini.",
            409
          ),
        };
      }

      await tx.stok.update({
        where: { id: stok.id },
        data: { jumlahTersedia: { decrement: jumlahDisalurkan } },
      });

      const distribution = await tx.distribusi.create({
        data: {
          stokId: stok.id,
          pengungsiId: pengungsi.id,
          petugasId: auth.session.userId,
          jumlahDisalurkan,
          keteranganPenyaluran: keteranganPenyaluran || null,
          tandaTanganAtauParafPenerima: signatureToSave,
        },
      });

      return { distribution };
    });

    if ("error" in result) return result.error;
    return NextResponse.json({ distribution: result.distribution }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/distributions]", err);
    return jsonError("INTERNAL_ERROR", "Gagal mencatat distribusi bantuan.", 500);
  }
}
