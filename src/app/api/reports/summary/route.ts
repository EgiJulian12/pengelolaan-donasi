import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { configGuard } from "@/lib/spl/guards";
import { requireAuth } from "@/lib/auth";
import { resolvePoskoScope } from "@/lib/spl/scope";

export async function GET(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const scope = await resolvePoskoScope(request.nextUrl.searchParams.get("poskoId"));
  if (!scope.ok) return scope.response;

  const poskoFilter = scope.poskoId ? { poskoId: scope.poskoId } : undefined;
  const f = guard.config.features;
  const in14Days = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

  const [
    totalPosko,
    totalPengungsi,
    totalRentan,
    stocks,
    totalDonasiBarang,
    totalDistribusi,
    cashAgg,
    procAgg,
    expiringSoonCount,
    recentDistributions,
  ] = await Promise.all([
    prisma.posko.count({ where: scope.poskoId ? { id: scope.poskoId } : undefined }),
    prisma.pengungsi.count({ where: poskoFilter }),
    f.vulnerablePriority
      ? prisma.pengungsi.count({
          where: { ...poskoFilter, kelompokRentan: { not: "TIDAK_ADA" } },
        })
      : Promise.resolve(0),
    prisma.stok.findMany({
      where: poskoFilter,
      include: { barangLogistik: { select: { kategoriBarang: true } } },
    }),
    prisma.donasiBarang.count({
      where: scope.poskoId ? { donasi: { poskoId: scope.poskoId } } : undefined,
    }),
    prisma.distribusi.count({
      where: scope.poskoId ? { stok: { poskoId: scope.poskoId } } : undefined,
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
    f.procurement
      ? prisma.pengadaan.aggregate({
          where: poskoFilter,
          _sum: { totalBiaya: true },
        })
      : Promise.resolve({ _sum: { totalBiaya: 0 } }),
    f.expiryTracking
      ? prisma.stok.count({
          where: {
            ...poskoFilter,
            tanggalKedaluwarsaTerdekat: { lte: in14Days },
          },
        })
      : Promise.resolve(0),
    prisma.distribusi.findMany({
      where: scope.poskoId ? { stok: { poskoId: scope.poskoId } } : undefined,
      orderBy: { tanggalWaktuDistribusi: "desc" },
      take: 5,
      include: {
        stok: {
          include: {
            barangLogistik: { select: { namaBarang: true, satuanDasar: true } },
            posko: { select: { namaPosko: true } },
          },
        },
        pengungsi: { select: { namaLengkap: true, kelompokRentan: true } },
        petugas: { select: { namaLengkap: true } },
      },
    }),
  ]);

  let totalStokUnit = 0;
  const kategoriMap = new Map<string, number>();
  for (const s of stocks) {
    totalStokUnit += s.jumlahTersedia;
    const kat = s.barangLogistik.kategoriBarang;
    kategoriMap.set(kat, (kategoriMap.get(kat) ?? 0) + s.jumlahTersedia);
  }

  const stokChart = Array.from(kategoriMap.entries()).map(([kategori, jumlah]) => ({
    kategori,
    jumlah,
  }));

  return NextResponse.json({
    summary: {
      totalPosko,
      totalPengungsi,
      totalRentan,
      totalStokUnit,
      totalDonasiBarang,
      totalDistribusi,
      totalDonasiUang: cashAgg._sum.nominalUang ?? 0,
      totalPengadaan: procAgg._sum.totalBiaya ?? 0,
      expiringSoonCount,
      stokChart,
      recentDistributions,
    },
  });
}
