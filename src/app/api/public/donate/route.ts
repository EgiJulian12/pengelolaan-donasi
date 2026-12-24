import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/spl/guards";
import { validatePoskoScope } from "@/lib/spl/scope";
import { handleZodError, jsonError } from "@/lib/api-response";

const PublicDonateSchema = z.object({
  poskoId: z.string().min(1),
  jenisDonasi: z.enum(["BARANG", "UANG"]),
  namaDonatur: z.string().min(2),
  nomorKontak: z.string().min(4),
  alamatAsal: z.string().min(2),
  catatanPenerimaan: z.string().optional(),
  barangLogistikId: z.string().optional(),
  jumlahBarang: z.number().int().positive().optional(),
  nominalUang: z.number().int().positive().optional(),
});

export async function POST(request: NextRequest) {
  const guard = requireFeature("publicPortal");
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const parsed = PublicDonateSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const d = parsed.data;
    const scope = await validatePoskoScope(d.poskoId);
    if (!scope.ok) return scope.response;

    if (d.jenisDonasi === "UANG") {
      if (!guard.config.features.cashDonation) {
        return jsonError("FEATURE_DISABLED", "Donasi uang tidak aktif pada varian ini.", 404);
      }
      if (!d.nominalUang) {
        return jsonError("VALIDATION_ERROR", "Nominal uang wajib diisi.", 400);
      }
    } else {
      if (!d.barangLogistikId || !d.jumlahBarang) {
        return jsonError(
          "VALIDATION_ERROR",
          "Barang logistik dan jumlah barang wajib diisi untuk donasi barang.",
          400
        );
      }
    }

    const receiptNo = `PUB-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 5)
      .toUpperCase()}`;

    await prisma.$transaction(async (tx) => {
      const donatur = await tx.donatur.create({
        data: {
          namaDonatur: d.namaDonatur,
          jenisDonatur: "INDIVIDU",
          nomorKontak: d.nomorKontak,
          alamatAsal: d.alamatAsal,
        },
      });

      if (d.jenisDonasi === "BARANG") {
        const item = await tx.barangLogistik.findUnique({
          where: { id: d.barangLogistikId! },
        });
        if (!item) throw new Error("ITEM_NOT_FOUND");

        await tx.donasi.create({
          data: {
            nomorTandaTerima: receiptNo,
            jenisDonasi: "BARANG",
            catatanPenerimaan: d.catatanPenerimaan || "Pengajuan donasi publik",
            poskoId: scope.poskoId!,
            donaturId: donatur.id,
            barang: {
              create: {
                barangLogistikId: item.id,
                jumlahBarang: d.jumlahBarang!,
                satuan: item.satuanDasar,
                kondisiKelayakan: "PERLU_SORTIR",
              },
            },
          },
        });
      } else {
        await tx.donasi.create({
          data: {
            nomorTandaTerima: receiptNo,
            jenisDonasi: "UANG",
            catatanPenerimaan: d.catatanPenerimaan || "Komitmen donasi dana publik",
            poskoId: scope.poskoId!,
            donaturId: donatur.id,
            uang: {
              create: {
                nominalUang: d.nominalUang!,
                mataUang: "IDR",
                caraPenyerahan: "Komitmen Portal Publik",
                peruntukanDana: "Logistik Posko",
              },
            },
          },
        });
      }
    });

    return NextResponse.json({ receiptNo }, { status: 201 });
  } catch (err) {
    if ((err as Error).message === "ITEM_NOT_FOUND") {
      return jsonError("NOT_FOUND", "Barang logistik tidak ditemukan.", 404);
    }
    console.error("[POST /api/public/donate]", err);
    return jsonError("INTERNAL_ERROR", "Gagal mengirim pengajuan donasi publik.", 500);
  }
}
