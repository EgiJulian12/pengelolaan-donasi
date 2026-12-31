// FR-REP-02 — ekspor laporan CSV (distribusi, donasi, stok, kebutuhan) dengan rentang tanggal.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/spl/guards";
import { requireAuth } from "@/lib/auth";
import { resolvePoskoScope } from "@/lib/spl/scope";

function csvCell(val: unknown): string {
  const s = String(val ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

export async function GET(request: NextRequest) {
  const guard = requireFeature("csvExport");
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA"]);
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const scope = await resolvePoskoScope(sp.get("poskoId"));
  if (!scope.ok) return scope.response;

  const fromStr = sp.get("from");
  const toStr = sp.get("to");
  const fromDate = fromStr ? new Date(fromStr) : undefined;
  const toDate = toStr ? new Date(`${toStr}T23:59:59.999Z`) : undefined;

  const dateFilter =
    fromDate || toDate
      ? {
          ...(fromDate ? { gte: fromDate } : {}),
          ...(toDate ? { lte: toDate } : {}),
        }
      : undefined;

  const [distributions, donations, stocks, needs] = await Promise.all([
    prisma.distribusi.findMany({
      where: {
        ...(scope.poskoId ? { stok: { poskoId: scope.poskoId } } : {}),
        ...(dateFilter ? { tanggalWaktuDistribusi: dateFilter } : {}),
      },
      orderBy: { tanggalWaktuDistribusi: "desc" },
      include: {
        stok: { include: { barangLogistik: true, posko: true } },
        pengungsi: true,
        petugas: true,
      },
    }),
    prisma.donasi.findMany({
      where: {
        ...(scope.poskoId ? { poskoId: scope.poskoId } : {}),
        ...(dateFilter ? { tanggalTerima: dateFilter } : {}),
      },
      orderBy: { tanggalTerima: "desc" },
      include: {
        donatur: true,
        posko: true,
        barang: { include: { barangLogistik: true } },
        uang: true,
      },
    }),
    prisma.stok.findMany({
      where: scope.poskoId ? { poskoId: scope.poskoId } : undefined,
      include: { posko: true, barangLogistik: true },
    }),
    guard.config.features.needsAssessment
      ? prisma.kebutuhanBantuan.findMany({
          where: scope.poskoId ? { poskoId: scope.poskoId } : undefined,
          include: { posko: true, barangLogistik: true },
        })
      : Promise.resolve([]),
  ]);

  const lines: string[] = [];

  lines.push("=== LAPORAN DISTRIBUSI BANTUAN ===");
  lines.push(["Tanggal", "Posko", "Barang", "Jumlah", "Satuan", "Penerima", "Penyalur"].map(csvCell).join(","));
  for (const d of distributions) {
    lines.push(
      [
        d.tanggalWaktuDistribusi.toISOString(),
        d.stok.posko.namaPosko,
        d.stok.barangLogistik.namaBarang,
        d.jumlahDisalurkan,
        d.stok.barangLogistik.satuanDasar,
        d.pengungsi.namaLengkap,
        d.petugas.namaLengkap,
      ]
        .map(csvCell)
        .join(",")
    );
  }

  lines.push("");
  lines.push("=== LAPORAN PENERIMAAN DONASI ===");
  lines.push(["Tanggal", "Nomor Tanda Terima", "Posko", "Donatur", "Jenis", "Detail", "Jumlah/Nominal"].map(csvCell).join(","));
  for (const don of donations) {
    const detail =
      don.jenisDonasi === "BARANG"
        ? `${don.barang?.barangLogistik.namaBarang ?? "-"} (${don.barang?.kondisiKelayakan ?? "-"})`
        : don.uang?.peruntukanDana ?? "Dana";
    const amt =
      don.jenisDonasi === "BARANG"
        ? `${don.barang?.jumlahBarang ?? 0} ${don.barang?.satuan ?? ""}`
        : `Rp${don.uang?.nominalUang ?? 0}`;
    lines.push(
      [
        don.tanggalTerima.toISOString(),
        don.nomorTandaTerima,
        don.posko.namaPosko,
        don.donatur.namaDonatur,
        don.jenisDonasi,
        detail,
        amt,
      ]
        .map(csvCell)
        .join(",")
    );
  }

  lines.push("");
  lines.push("=== STOK LOGISTIK TERKINI ===");
  lines.push(["Posko", "Barang", "Kategori", "Tersedia", "Satuan", "Lokasi"].map(csvCell).join(","));
  for (const s of stocks) {
    lines.push(
      [
        s.posko.namaPosko,
        s.barangLogistik.namaBarang,
        s.barangLogistik.kategoriBarang,
        s.jumlahTersedia,
        s.barangLogistik.satuanDasar,
        s.lokasiPenyimpanan,
      ]
        .map(csvCell)
        .join(",")
    );
  }

  if (guard.config.features.needsAssessment) {
    lines.push("");
    lines.push("=== KEBUTUHAN BANTUAN POSKO ===");
    lines.push(["Posko", "Barang", "Dibutuhkan", "Prioritas", "Status"].map(csvCell).join(","));
    for (const n of needs) {
      lines.push(
        [
          n.posko.namaPosko,
          n.barangLogistik.namaBarang,
          n.jumlahDibutuhkan,
          n.tingkatPrioritas,
          n.statusPemenuhan,
        ]
          .map(csvCell)
          .join(",")
      );
    }
  }

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="poskolog-laporan-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
