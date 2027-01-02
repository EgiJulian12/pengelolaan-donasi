// FR-DON-01 & FR-DON-02 — pencatatan donasi barang/uang, verifikasi kelayakan, dan pengajuan donasi publik.
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { configGuard, requireFeature } from "@/lib/spl/guards";
import { requireAuth } from "@/lib/auth";
import { resolvePoskoScope, validatePoskoScope } from "@/lib/spl/scope";
import { syncNeedStatusForStock } from "@/lib/needs-sync";
import { getAvailableCashBalance } from "@/lib/domain-helpers";
import { handleZodError, jsonError } from "@/lib/api-response";
import { isValidImageDataUrl, MAX_BUKTI_LENGTH } from "@/lib/image-data";

const DonaturSchema = z.object({
  namaDonatur: z.string().min(2),
  jenisDonatur: z.enum(["INDIVIDU", "KOMUNITAS", "LEMBAGA_USAHA", "PEMERINTAH"]),
  nomorKontak: z.string().min(4),
  alamatAsal: z.string().min(2),
});

const CreateGoodsDonationSchema = z.object({
  poskoId: z.string().min(1),
  jenisDonasi: z.literal("BARANG"),
  donatur: DonaturSchema,
  barangLogistikId: z.string().min(1),
  jumlahBarang: z.number().int().positive(),
  satuan: z.string().min(1),
  kondisiKelayakan: z.enum(["LAYAK", "PERLU_SORTIR", "RUSAK"]),
  tanggalKedaluwarsa: z.string().optional(),
  catatanPenerimaan: z.string().optional(),
});

const CreateCashDonationSchema = z.object({
  poskoId: z.string().min(1),
  jenisDonasi: z.literal("UANG"),
  donatur: DonaturSchema,
  nominalUang: z.number().int().positive(),
  caraPenyerahan: z.string().min(2),
  peruntukanDana: z.string().min(2),
  catatanPenerimaan: z.string().optional(),
  buktiTransfer: z
    .string()
    .max(MAX_BUKTI_LENGTH, "Ukuran foto bukti transfer terlalu besar.")
    .refine(isValidImageDataUrl, "Format foto bukti transfer tidak valid.")
    .optional(),
});

const PatchDonationSchema = z.object({
  id: z.string().min(1),
  kondisiKelayakan: z.enum(["LAYAK", "PERLU_SORTIR", "RUSAK"]).optional(),
  // Aksi verifikasi petugas atas pengajuan donasi publik
  aksi: z.enum(["TERIMA", "TOLAK"]).optional(),
  catatanVerifikasi: z.string().optional(),
});

export async function GET(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA", "CONTACT_PERSON"]);
  if (!auth.ok) return auth.response;

  const scope = await resolvePoskoScope(request.nextUrl.searchParams.get("poskoId"));
  if (!scope.ok) return scope.response;

  // Saat fitur Donasi Uang nonaktif (mis. P1 posko-ringkas), riwayat donasi UANG
  // tidak boleh tampil di daftar penerimaan donasi.
  const cashEnabled = guard.config.features.cashDonation;
  const poskoFilter = scope.poskoId ? { poskoId: scope.poskoId } : {};
  const where = cashEnabled
    ? poskoFilter
    : { ...poskoFilter, jenisDonasi: "BARANG" as const };

  const [rows, cashBalance] = await Promise.all([
    prisma.donasi.findMany({
      where,
      orderBy: { tanggalTerima: "desc" },
      include: {
        donatur: true,
        petugas: { select: { namaLengkap: true } },
        posko: { select: { id: true, namaPosko: true } },
        barang: {
          include: {
            barangLogistik: { select: { namaBarang: true, satuanDasar: true } },
          },
        },
        uang: true,
      },
    }),
    guard.config.features.cashDonation ? getAvailableCashBalance(scope.poskoId) : Promise.resolve(0),
  ]);

  const donations = rows.map((d) => ({
    ...d,
    petugas: d.petugas ?? { namaLengkap: "Donasi Publik" },
  }));

  // Ringkasan pengajuan publik yang perlu ditindaklanjuti petugas
  const pendingPublicDonations = donations.filter(
    (d) => d.statusKonfirmasi === "MENUNGGU_PETUGAS"
  ).length;

  return NextResponse.json({ donations, cashBalance, pendingPublicDonations });
}

export async function POST(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA", "CONTACT_PERSON"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();

    if (body?.jenisDonasi === "UANG") {
      const cashGuard = requireFeature("cashDonation");
      if (!cashGuard.ok) return cashGuard.response;

      const parsed = CreateCashDonationSchema.safeParse(body);
      if (!parsed.success) return handleZodError(parsed.error);

      const scope = await validatePoskoScope(parsed.data.poskoId);
      if (!scope.ok) return scope.response;

      const receiptNo = `DON-${Date.now().toString(36).toUpperCase()}-${Math.random()
        .toString(36)
        .slice(2, 5)
        .toUpperCase()}`;

      const donation = await prisma.$transaction(async (tx) => {
        const donatur = await tx.donatur.create({ data: parsed.data.donatur });
        return tx.donasi.create({
          data: {
            nomorTandaTerima: receiptNo,
            jenisDonasi: "UANG",
            // Pencatatan oleh petugas = dana sudah diterima & diverifikasi
            statusKonfirmasi: "TERVERIFIKASI",
            diverifikasiPada: new Date(),
            catatanPenerimaan: parsed.data.catatanPenerimaan ?? null,
            poskoId: scope.poskoId!,
            donaturId: donatur.id,
            petugasId: auth.session.userId,
            uang: {
              create: {
                nominalUang: parsed.data.nominalUang,
                mataUang: "IDR",
                caraPenyerahan: parsed.data.caraPenyerahan,
                peruntukanDana: parsed.data.peruntukanDana,
                buktiTransfer: parsed.data.buktiTransfer ?? null,
              },
            },
          },
        });
      });

      return NextResponse.json({ donation }, { status: 201 });
    }

    const parsed = CreateGoodsDonationSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const scope = await validatePoskoScope(parsed.data.poskoId);
    if (!scope.ok) return scope.response;

    const item = await prisma.barangLogistik.findUnique({
      where: { id: parsed.data.barangLogistikId },
    });
    if (!item) return jsonError("NOT_FOUND", "Barang logistik tidak ditemukan.", 404);

    if (
      guard.config.features.expiryTracking &&
      item.apakahMudahKedaluwarsa &&
      !parsed.data.tanggalKedaluwarsa
    ) {
      return jsonError(
        "VALIDATION_ERROR",
        "Tanggal kedaluwarsa wajib diisi untuk barang yang mudah kedaluwarsa.",
        400
      );
    }

    const expiryDate =
      guard.config.features.expiryTracking && parsed.data.tanggalKedaluwarsa
        ? new Date(parsed.data.tanggalKedaluwarsa)
        : null;

    const receiptNo = `DON-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 5)
      .toUpperCase()}`;

    const donation = await prisma.$transaction(async (tx) => {
      const donatur = await tx.donatur.create({ data: parsed.data.donatur });
      const nowVerified = new Date();
      const created = await tx.donasi.create({
        data: {
          nomorTandaTerima: receiptNo,
          jenisDonasi: "BARANG",
          // Pencatatan oleh petugas = barang sudah diterima di posko
          statusKonfirmasi: "TERVERIFIKASI",
          diverifikasiPada: nowVerified,
          catatanPenerimaan: parsed.data.catatanPenerimaan ?? null,
          poskoId: scope.poskoId!,
          donaturId: donatur.id,
          petugasId: auth.session.userId,
          barang: {
            create: {
              barangLogistikId: parsed.data.barangLogistikId,
              jumlahBarang: parsed.data.jumlahBarang,
              satuan: parsed.data.satuan,
              kondisiKelayakan: parsed.data.kondisiKelayakan,
              tanggalKedaluwarsa: expiryDate,
            },
          },
        },
      });

      if (parsed.data.kondisiKelayakan === "LAYAK") {
        const existingStok = await tx.stok.findUnique({
          where: {
            poskoId_barangLogistikId: {
              poskoId: scope.poskoId!,
              barangLogistikId: parsed.data.barangLogistikId,
            },
          },
        });

        const nextExpiry =
          expiryDate && existingStok?.tanggalKedaluwarsaTerdekat
            ? expiryDate < existingStok.tanggalKedaluwarsaTerdekat
              ? expiryDate
              : existingStok.tanggalKedaluwarsaTerdekat
            : expiryDate ?? existingStok?.tanggalKedaluwarsaTerdekat ?? null;

        await tx.stok.upsert({
          where: {
            poskoId_barangLogistikId: {
              poskoId: scope.poskoId!,
              barangLogistikId: parsed.data.barangLogistikId,
            },
          },
          update: {
            jumlahTersedia: { increment: parsed.data.jumlahBarang },
            tanggalKedaluwarsaTerdekat: nextExpiry,
            tanggalPemeriksaanTerakhir: new Date(),
          },
          create: {
            poskoId: scope.poskoId!,
            barangLogistikId: parsed.data.barangLogistikId,
            jumlahTersedia: parsed.data.jumlahBarang,
            tanggalKedaluwarsaTerdekat: expiryDate,
          },
        });

        await syncNeedStatusForStock(tx, scope.poskoId!, parsed.data.barangLogistikId);
      }

      return created;
    });

    return NextResponse.json({ donation }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/donations]", err);
    return jsonError("INTERNAL_ERROR", "Gagal mencatat penerimaan donasi.", 500);
  }
}

export async function PATCH(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA", "CONTACT_PERSON"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = PatchDonationSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const donasi = await prisma.donasi.findUnique({
      where: { id: parsed.data.id },
      include: { barang: true, uang: true },
    });

    if (!donasi) {
      return jsonError("NOT_FOUND", "Donasi tidak ditemukan.", 404);
    }

    // Donasi UANG hanya boleh diverifikasi bila fitur Donasi Uang aktif pada varian produk.
    // Tanpa guard ini, varian P1 (cashDonation=false) tetap dapat mengubah status donasi uang
    // menjadi TERVERIFIKASI sehingga memengaruhi saldo dana.
    if (donasi.jenisDonasi === "UANG") {
      const cashGuard = requireFeature("cashDonation");
      if (!cashGuard.ok) return cashGuard.response;
    }

    const scope = await validatePoskoScope(donasi.poskoId);
    if (!scope.ok) return scope.response;

    /* ---------- Aksi verifikasi petugas atas pengajuan donasi publik ---------- */
    if (parsed.data.aksi) {
      if (donasi.statusKonfirmasi === "TERVERIFIKASI") {
        return jsonError(
          "INVALID_STATUS_TRANSITION",
          "Donasi ini sudah terverifikasi dan bersifat final.",
          409
        );
      }
      if (donasi.statusKonfirmasi === "DIBATALKAN") {
        return jsonError(
          "INVALID_STATUS_TRANSITION",
          "Donasi yang sudah dibatalkan tidak dapat diverifikasi.",
          409
        );
      }
      if (donasi.statusKonfirmasi !== "MENUNGGU_PETUGAS") {
        return jsonError(
          "INVALID_STATUS_TRANSITION",
          "Donatur belum mengonfirmasi pengiriman/transfer untuk pengajuan ini.",
          409
        );
      }

      const catatan = parsed.data.catatanVerifikasi?.trim() || null;

      if (parsed.data.aksi === "TOLAK") {
        await prisma.donasi.update({
          where: { id: donasi.id },
          data: {
            statusKonfirmasi: "DIBATALKAN",
            catatanVerifikasi: catatan || "Ditolak oleh petugas.",
          },
        });
        return NextResponse.json({ ok: true, statusKonfirmasi: "DIBATALKAN" });
      }

      // aksi === "TERIMA": barang diterima di posko & layak → tambah stok; dana masuk → saldo.
      if (donasi.jenisDonasi === "BARANG") {
        if (!donasi.barang) {
          return jsonError("NOT_FOUND", "Detail donasi barang tidak ditemukan.", 404);
        }
        const barang = donasi.barang;
        const kondisiBaru = parsed.data.kondisiKelayakan ?? "PERLU_SORTIR";
        const sudahLayak = barang.kondisiKelayakan === "LAYAK";

        await prisma.$transaction(async (tx) => {
          await tx.donasiBarang.update({
            where: { id: barang.id },
            data: { kondisiKelayakan: kondisiBaru },
          });
          await tx.donasi.update({
            where: { id: donasi.id },
            data: {
              statusKonfirmasi: "TERVERIFIKASI",
              diverifikasiPada: new Date(),
              petugasId: auth.session.userId,
              catatanVerifikasi: catatan || "Barang diterima di posko.",
            },
          });

          // Tambah stok hanya sekali saat status berubah menjadi LAYAK
          if (kondisiBaru === "LAYAK" && !sudahLayak) {
            await tx.stok.upsert({
              where: {
                poskoId_barangLogistikId: {
                  poskoId: donasi.poskoId,
                  barangLogistikId: barang.barangLogistikId,
                },
              },
              update: {
                jumlahTersedia: { increment: barang.jumlahBarang },
                tanggalPemeriksaanTerakhir: new Date(),
              },
              create: {
                poskoId: donasi.poskoId,
                barangLogistikId: barang.barangLogistikId,
                jumlahTersedia: barang.jumlahBarang,
                tanggalKedaluwarsaTerdekat: barang.tanggalKedaluwarsa,
              },
            });
            await syncNeedStatusForStock(tx, donasi.poskoId, barang.barangLogistikId);
          }
        });

        return NextResponse.json({ ok: true, statusKonfirmasi: "TERVERIFIKASI" });
      }

      // Donasi UANG: dana sudah masuk rekening posko → masuk saldo terverifikasi
      await prisma.donasi.update({
        where: { id: donasi.id },
        data: {
          statusKonfirmasi: "TERVERIFIKASI",
          diverifikasiPada: new Date(),
          petugasId: auth.session.userId,
          catatanVerifikasi: catatan || "Dana masuk rekening posko.",
        },
      });
      return NextResponse.json({ ok: true, statusKonfirmasi: "TERVERIFIKASI" });
    }

    /* ---------- Verifikasi kelayakan donasi barang (alur lama) ---------- */
    const kondisiBaru = parsed.data.kondisiKelayakan;
    if (!donasi.barang || !kondisiBaru) {
      return jsonError("NOT_FOUND", "Donasi barang tidak ditemukan.", 404);
    }

    if (donasi.barang.kondisiKelayakan === "LAYAK") {
      return jsonError(
        "INVALID_STATUS_TRANSITION",
        "Donasi yang sudah berstatus LAYAK bersifat final.",
        409
      );
    }

    const barang = donasi.barang;
    await prisma.$transaction(async (tx) => {
      await tx.donasiBarang.update({
        where: { id: barang.id },
        data: { kondisiKelayakan: kondisiBaru },
      });

      if (kondisiBaru === "LAYAK") {
        await tx.stok.upsert({
          where: {
            poskoId_barangLogistikId: {
              poskoId: donasi.poskoId,
              barangLogistikId: barang.barangLogistikId,
            },
          },
          update: {
            jumlahTersedia: { increment: barang.jumlahBarang },
            tanggalPemeriksaanTerakhir: new Date(),
          },
          create: {
            poskoId: donasi.poskoId,
            barangLogistikId: barang.barangLogistikId,
            jumlahTersedia: barang.jumlahBarang,
            tanggalKedaluwarsaTerdekat: barang.tanggalKedaluwarsa,
          },
        });

        await syncNeedStatusForStock(tx, donasi.poskoId, barang.barangLogistikId);
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[PATCH /api/donations]", err);
    return jsonError("INTERNAL_ERROR", "Gagal memverifikasi donasi.", 500);
  }
}
