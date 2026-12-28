// FR-PUB-01 & NFR-05 — portal transparansi publik tanpa data pribadi sensitif.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/spl/guards";
import { resolvePoskoScope } from "@/lib/spl/scope";
import { jsonError } from "@/lib/api-response";

export async function GET() {
  const guard = requireFeature("publicPortal");
  if (!guard.ok) return guard.response;

  try {
    const scope = await resolvePoskoScope();
    if (!scope.ok) return scope.response;

    const f = guard.config.features;
    const poskoFilter = scope.poskoId ? { poskoId: scope.poskoId } : undefined;

    const [disasters, shelters, urgentNeeds, catalog, contactPersons, barangAgg, uangAgg, distAgg] =
      await Promise.all([
        prisma.bencana.findMany({
          orderBy: { tanggalMulai: "desc" },
          include: {
            wilayah: { include: { wilayah: true } },
            posko: {
              where: scope.poskoId ? { id: scope.poskoId } : undefined,
              select: {
                id: true,
                namaPosko: true,
                alamatLokasi: true,
                kapasitasTampung: true,
                statusOperasional: true,
                namaBank: true,
                nomorRekening: true,
                namaPemilikRekening: true,
                _count: { select: { pengungsi: true } },
              },
            },
          },
        }),
        prisma.posko.findMany({
          where: scope.poskoId ? { id: scope.poskoId } : undefined,
          orderBy: [{ tanggalDidirikan: "asc" }],
          select: {
            id: true,
            namaPosko: true,
            alamatLokasi: true,
            kapasitasTampung: true,
            statusOperasional: true,
            namaBank: true,
            nomorRekening: true,
            namaPemilikRekening: true,
            _count: { select: { pengungsi: true } },
          },
        }),
        f.needsAssessment
          ? prisma.kebutuhanBantuan.findMany({
              where: { ...poskoFilter, statusPemenuhan: { not: "TERPENUHI" } },
              orderBy: { tanggalIdentifikasi: "desc" },
              include: {
                barangLogistik: { select: { id: true, namaBarang: true, satuanDasar: true } },
                posko: { select: { id: true, namaPosko: true } },
              },
            })
          : Promise.resolve([]),
        prisma.barangLogistik.findMany({
          orderBy: { namaBarang: "asc" },
          select: { id: true, namaBarang: true, kategoriBarang: true, satuanDasar: true },
        }),
        f.contactPerson
          ? prisma.petugas.findMany({
              where: {
                aktif: true,
                roles: { has: "CONTACT_PERSON" },
                ...(scope.poskoId ? { poskoId: scope.poskoId } : {}),
              },
              select: {
                id: true,
                namaLengkap: true,
                posko: { select: { id: true, namaPosko: true } },
                contactPerson: {
                  select: {
                    saluranKomunikasi: true,
                    jamSiaga: true,
                    areaLayananDonatur: true,
                  },
                },
              },
            })
          : Promise.resolve([]),
        prisma.donasiBarang.aggregate({
          where: {
            kondisiKelayakan: "LAYAK",
            donasi: {
              statusKonfirmasi: "TERVERIFIKASI",
              ...(scope.poskoId ? { poskoId: scope.poskoId } : {}),
            },
          },
          _sum: { jumlahBarang: true },
        }),
        f.cashDonation
          ? prisma.donasiUang.aggregate({
              where: {
                donasi: {
                  statusKonfirmasi: "TERVERIFIKASI",
                  ...(scope.poskoId ? { poskoId: scope.poskoId } : {}),
                },
              },
              _sum: { nominalUang: true },
            })
          : Promise.resolve({ _sum: { nominalUang: 0 } }),
        prisma.distribusi.aggregate({
          where: scope.poskoId ? { stok: { poskoId: scope.poskoId } } : undefined,
          _sum: { jumlahDisalurkan: true },
        }),
      ]);

    const formattedCPs = contactPersons.map((cp) => ({
      id: cp.id,
      namaLengkap: cp.namaLengkap,
      saluranKomunikasi: cp.contactPerson?.saluranKomunikasi ?? null,
      jamSiaga: cp.contactPerson?.jamSiaga ?? null,
      areaLayananDonatur: cp.contactPerson?.areaLayananDonatur ?? null,
      posko: cp.posko,
    }));

    return NextResponse.json({
      disasters,
      shelters,
      urgentNeeds,
      catalog,
      contactPersons: formattedCPs,
      transparency: {
        totalBarangDiterima: barangAgg._sum.jumlahBarang ?? 0,
        totalDonasiUang: uangAgg._sum.nominalUang ?? 0,
        totalUnitDisalurkan: distAgg._sum.jumlahDisalurkan ?? 0,
      },
      features: {
        cashDonation: f.cashDonation,
        needsAssessment: f.needsAssessment,
      },
    });
  } catch (err) {
    console.error("[GET /api/public/overview]", err);
    return jsonError("SERVICE_UNAVAILABLE", "Database publik sedang tidak tersedia.", 503);
  }
}
