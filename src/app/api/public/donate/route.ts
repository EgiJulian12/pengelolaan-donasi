// FR-PUB-01 — pengajuan dan konfirmasi donasi publik (barang/uang).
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

const ConfirmSchema = z.object({
  receiptNo: z.string().min(4),
  action: z.enum(["KONFIRMASI", "BATAL"]),
  // Konfirmasi donasi BARANG
  kurir: z.string().optional(),
  nomorResi: z.string().optional(),
  tanggalKirim: z.string().optional(),
  // Konfirmasi donasi UANG
  bankPengirim: z.string().optional(),
  namaPengirim: z.string().optional(),
  nomorReferensi: z.string().optional(),
  tanggalTransfer: z.string().optional(),
});

type PoskoRekening = {
  namaBank: string | null;
  nomorRekening: string | null;
  namaPemilikRekening: string | null;
};

function formatRekening(posko: PoskoRekening): string | null {
  if (!posko.nomorRekening) return null;
  const parts = [
    posko.namaBank ? posko.namaBank : null,
    posko.nomorRekening,
    posko.namaPemilikRekening ? `a.n. ${posko.namaPemilikRekening}` : null,
  ].filter(Boolean);
  return parts.join(" · ");
}

function toPublicDonationView(donasi: {
  nomorTandaTerima: string;
  jenisDonasi: "BARANG" | "UANG";
  statusKonfirmasi: string;
  tanggalTerima: Date;
  catatanPenerimaan: string | null;
  diverifikasiPada: Date | null;
  catatanVerifikasi: string | null;
  donatur: { namaDonatur: string };
  posko: PoskoRekening & { namaPosko: string; alamatLokasi: string };
  barang: {
    jumlahBarang: number;
    satuan: string;
    kondisiKelayakan: string;
    kurir: string | null;
    nomorResi: string | null;
    tanggalKirim: Date | null;
    barangLogistik: { namaBarang: string };
  } | null;
  uang: {
    nominalUang: number;
    caraPenyerahan: string;
    peruntukanDana: string;
    rekeningTujuan: string | null;
    bankPengirim: string | null;
    namaPengirim: string | null;
    nomorReferensi: string | null;
    tanggalTransfer: Date | null;
  } | null;
}) {
  const rekening =
    donasi.jenisDonasi === "UANG"
      ? {
          namaBank: donasi.posko.namaBank,
          nomorRekening: donasi.posko.nomorRekening,
          namaPemilikRekening: donasi.posko.namaPemilikRekening,
          ringkasan: donasi.uang?.rekeningTujuan ?? formatRekening(donasi.posko),
        }
      : null;

  return {
    nomorTandaTerima: donasi.nomorTandaTerima,
    jenisDonasi: donasi.jenisDonasi,
    statusKonfirmasi: donasi.statusKonfirmasi,
    tanggalTerima: donasi.tanggalTerima,
    catatanPenerimaan: donasi.catatanPenerimaan,
    diverifikasiPada: donasi.diverifikasiPada,
    catatanVerifikasi: donasi.catatanVerifikasi,
    namaDonatur: donasi.donatur.namaDonatur,
    posko: {
      namaPosko: donasi.posko.namaPosko,
      alamatLokasi: donasi.posko.alamatLokasi,
    },
    barang: donasi.barang
      ? {
          namaBarang: donasi.barang.barangLogistik.namaBarang,
          jumlahBarang: donasi.barang.jumlahBarang,
          satuan: donasi.barang.satuan,
          kondisiKelayakan: donasi.barang.kondisiKelayakan,
          kurir: donasi.barang.kurir,
          nomorResi: donasi.barang.nomorResi,
          tanggalKirim: donasi.barang.tanggalKirim,
        }
      : null,
    uang: donasi.uang
      ? {
          nominalUang: donasi.uang.nominalUang,
          caraPenyerahan: donasi.uang.caraPenyerahan,
          peruntukanDana: donasi.uang.peruntukanDana,
          bankPengirim: donasi.uang.bankPengirim,
          namaPengirim: donasi.uang.namaPengirim,
          nomorReferensi: donasi.uang.nomorReferensi,
          tanggalTransfer: donasi.uang.tanggalTransfer,
        }
      : null,
    rekening,
  };
}

/**
 * POST /api/public/donate — mengirim pengajuan/komitmen donasi publik (barang atau uang).
 * Status awal selalu MENUNGGU_DONOR: donor belum mengirim barang / belum mentransfer.
 * Rekening tujuan donasi uang disertakan pada respons agar donor tahu ke mana transfer.
 */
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

    const posko = await prisma.posko.findUnique({
      where: { id: scope.poskoId! },
      select: {
        id: true,
        namaBank: true,
        nomorRekening: true,
        namaPemilikRekening: true,
      },
    });
    if (!posko) return jsonError("NOT_FOUND", "Posko tujuan tidak ditemukan.", 404);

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
            statusKonfirmasi: "MENUNGGU_DONOR",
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
            statusKonfirmasi: "MENUNGGU_DONOR",
            catatanPenerimaan: d.catatanPenerimaan || "Komitmen donasi dana publik",
            poskoId: scope.poskoId!,
            donaturId: donatur.id,
            uang: {
              create: {
                nominalUang: d.nominalUang!,
                mataUang: "IDR",
                caraPenyerahan: "Transfer Bank",
                peruntukanDana: "Logistik Posko",
                rekeningTujuan: formatRekening(posko),
              },
            },
          },
        });
      }
    });

    return NextResponse.json(
      {
        receiptNo,
        statusKonfirmasi: "MENUNGGU_DONOR",
        jenisDonasi: d.jenisDonasi,
        ...(d.jenisDonasi === "UANG"
          ? {
              rekening: {
                namaBank: posko.namaBank,
                nomorRekening: posko.nomorRekening,
                namaPemilikRekening: posko.namaPemilikRekening,
                ringkasan: formatRekening(posko),
              },
            }
          : {}),
      },
      { status: 201 }
    );
  } catch (err) {
    if ((err as Error).message === "ITEM_NOT_FOUND") {
      return jsonError("NOT_FOUND", "Barang logistik tidak ditemukan.", 404);
    }
    console.error("[POST /api/public/donate]", err);
    return jsonError("INTERNAL_ERROR", "Gagal mengirim pengajuan donasi publik.", 500);
  }
}

/**
 * GET /api/public/donate?receiptNo=XXX — lacak status pengajuan donasi publik
 * berdasarkan nomor tanda terima (tanpa data pribadi sensitif donatur).
 */
export async function GET(request: NextRequest) {
  const guard = requireFeature("publicPortal");
  if (!guard.ok) return guard.response;

  const receiptNo = request.nextUrl.searchParams.get("receiptNo")?.trim().toUpperCase();
  if (!receiptNo) {
    return jsonError("VALIDATION_ERROR", "Nomor tanda terima wajib diisi.", 400);
  }

  try {
    const donasi = await prisma.donasi.findUnique({
      where: { nomorTandaTerima: receiptNo },
      include: {
        donatur: { select: { namaDonatur: true } },
        posko: {
          select: {
            namaPosko: true,
            alamatLokasi: true,
            namaBank: true,
            nomorRekening: true,
            namaPemilikRekening: true,
          },
        },
        barang: { include: { barangLogistik: { select: { namaBarang: true } } } },
        uang: true,
      },
    });

    if (!donasi) {
      return jsonError("NOT_FOUND", "Nomor tanda terima tidak ditemukan.", 404);
    }

    return NextResponse.json({ donation: toPublicDonationView(donasi) });
  } catch (err) {
    console.error("[GET /api/public/donate]", err);
    return jsonError("INTERNAL_ERROR", "Gagal mengambil status donasi.", 500);
  }
}

/**
 * PATCH /api/public/donate — konfirmasi dari donatur publik:
 *  - BARANG: konfirmasi pengiriman barang (kurir, no. resi, tanggal kirim) → MENUNGGU_PETUGAS
 *  - UANG  : konfirmasi transfer dana (bank pengirim, nama pengirim, referensi, tanggal) → MENUNGGU_PETUGAS
 *  - BATAL : membatalkan pengajuan selama masih MENUNGGU_DONOR
 */
export async function PATCH(request: NextRequest) {
  const guard = requireFeature("publicPortal");
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const parsed = ConfirmSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const receiptNo = parsed.data.receiptNo.trim().toUpperCase();
    const donasi = await prisma.donasi.findUnique({
      where: { nomorTandaTerima: receiptNo },
      include: { barang: true, uang: true },
    });
    if (!donasi) {
      return jsonError("NOT_FOUND", "Nomor tanda terima tidak ditemukan.", 404);
    }

    if (donasi.statusKonfirmasi !== "MENUNGGU_DONOR") {
      return jsonError(
        "INVALID_STATUS_TRANSITION",
        "Pengajuan ini sudah dikonfirmasi atau sudah diproses petugas.",
        409
      );
    }

    if (parsed.data.action === "BATAL") {
      await prisma.donasi.update({
        where: { id: donasi.id },
        data: { statusKonfirmasi: "DIBATALKAN", catatanVerifikasi: "Dibatalkan oleh donatur." },
      });
      return NextResponse.json({ statusKonfirmasi: "DIBATALKAN" });
    }

    if (donasi.jenisDonasi === "BARANG") {
      const kurir = parsed.data.kurir?.trim() ?? "";
      if (kurir.length < 2) {
        return jsonError(
          "VALIDATION_ERROR",
          "Nama kurir / ekspedisi wajib diisi untuk konfirmasi donasi barang.",
          400
        );
      }
      if (!donasi.barang) {
        return jsonError("NOT_FOUND", "Detail barang donasi tidak ditemukan.", 404);
      }
      const data = parsed.data;
      const tanggalKirim = data.tanggalKirim ? new Date(data.tanggalKirim) : new Date();
      await prisma.$transaction(async (tx) => {
        await tx.donasiBarang.update({
          where: { id: donasi.barang!.id },
          data: {
            kurir,
            nomorResi: data.nomorResi?.trim() || null,
            tanggalKirim: Number.isNaN(tanggalKirim.getTime()) ? new Date() : tanggalKirim,
          },
        });
        await tx.donasi.update({
          where: { id: donasi.id },
          data: { statusKonfirmasi: "MENUNGGU_PETUGAS" },
        });
      });
    } else {
      const bankPengirim = parsed.data.bankPengirim?.trim() ?? "";
      const namaPengirim = parsed.data.namaPengirim?.trim() ?? "";
      if (bankPengirim.length < 2 || namaPengirim.length < 2) {
        return jsonError(
          "VALIDATION_ERROR",
          "Bank pengirim dan nama pemilik rekening pengirim wajib diisi untuk konfirmasi donasi uang.",
          400
        );
      }
      if (!donasi.uang) {
        return jsonError("NOT_FOUND", "Detail donasi uang tidak ditemukan.", 404);
      }
      const data = parsed.data;
      const tanggalTransfer = data.tanggalTransfer ? new Date(data.tanggalTransfer) : new Date();
      await prisma.$transaction(async (tx) => {
        await tx.donasiUang.update({
          where: { id: donasi.uang!.id },
          data: {
            bankPengirim,
            namaPengirim,
            nomorReferensi: data.nomorReferensi?.trim() || null,
            tanggalTransfer: Number.isNaN(tanggalTransfer.getTime())
              ? new Date()
              : tanggalTransfer,
          },
        });
        await tx.donasi.update({
          where: { id: donasi.id },
          data: { statusKonfirmasi: "MENUNGGU_PETUGAS" },
        });
      });
    }

    return NextResponse.json({ statusKonfirmasi: "MENUNGGU_PETUGAS" });
  } catch (err) {
    console.error("[PATCH /api/public/donate]", err);
    return jsonError("INTERNAL_ERROR", "Gagal mengonfirmasi donasi publik.", 500);
  }
}
