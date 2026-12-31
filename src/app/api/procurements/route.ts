// FR-PRO-01 & FR-PRO-02 — pengelolaan pemasok/pengadaan, validasi saldo donasi uang, dan penerimaan barang final.
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/spl/guards";
import { requireAuth } from "@/lib/auth";
import { resolvePoskoScope, validatePoskoScope } from "@/lib/spl/scope";
import { syncNeedStatusForStock } from "@/lib/needs-sync";
import { handleZodError, jsonError } from "@/lib/api-response";
import { getAvailableCashBalance } from "@/lib/domain-helpers";

const CreateSupplierSchema = z.object({
  type: z.literal("SUPPLIER"),
  namaPemasok: z.string().min(2),
  jenisUsaha: z.string().min(2),
  alamatToko: z.string().min(2),
  nomorKontak: z.string().min(4),
});

const CreateProcurementSchema = z.object({
  poskoId: z.string().min(1),
  pemasokId: z.string().min(1),
  barangLogistikId: z.string().min(1),
  kebutuhanBantuanId: z.string().min(1),
  jumlahDibeli: z.number().int().positive(),
  totalBiaya: z.number().int().positive(),
  nomorNotaPembelian: z.string().min(3),
});

const PatchProcurementSchema = z.object({
  id: z.string().min(1),
  statusPengirimanBarang: z.enum(["DIPESAN", "DALAM_PENGIRIMAN", "DITERIMA"]),
});

export async function GET(request: NextRequest) {
  const guard = requireFeature("procurement");
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA"]);
  if (!auth.ok) return auth.response;

  const scope = await resolvePoskoScope(request.nextUrl.searchParams.get("poskoId"));
  if (!scope.ok) return scope.response;

  const [procurements, suppliers, availableBalance] = await Promise.all([
    prisma.pengadaan.findMany({
      where: scope.poskoId ? { poskoId: scope.poskoId } : undefined,
      orderBy: { tanggalPengadaan: "desc" },
      include: {
        pemasok: { select: { namaPemasok: true } },
        barangLogistik: { select: { namaBarang: true, satuanDasar: true } },
        posko: { select: { namaPosko: true } },
        kebutuhanBantuan: { select: { id: true, jumlahDibutuhkan: true } },
      },
    }),
    prisma.pemasok.findMany({ orderBy: { namaPemasok: "asc" } }),
    getAvailableCashBalance(scope.poskoId),
  ]);

  return NextResponse.json({ procurements, suppliers, availableBalance });
}

export async function POST(request: NextRequest) {
  const guard = requireFeature("procurement");
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();

    if (body?.type === "SUPPLIER") {
      const parsed = CreateSupplierSchema.safeParse(body);
      if (!parsed.success) return handleZodError(parsed.error);

      const supplier = await prisma.pemasok.create({
        data: {
          namaPemasok: parsed.data.namaPemasok,
          jenisUsaha: parsed.data.jenisUsaha,
          alamatToko: parsed.data.alamatToko,
          nomorKontak: parsed.data.nomorKontak,
        },
      });
      return NextResponse.json({ supplier }, { status: 201 });
    }

    if (!body?.kebutuhanBantuanId) {
      return jsonError(
        "NEED_REQUIRED",
        "Pengadaan wajib mengacu pada Kebutuhan Bantuan yang sesuai.",
        400
      );
    }

    const parsed = CreateProcurementSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const d = parsed.data;
    const scope = await validatePoskoScope(d.poskoId);
    if (!scope.ok) return scope.response;

    const need = await prisma.kebutuhanBantuan.findUnique({
      where: { id: d.kebutuhanBantuanId },
    });
    if (!need) {
      return jsonError("NOT_FOUND", "Data Kebutuhan Bantuan tidak ditemukan.", 404);
    }
    if (need.poskoId !== scope.poskoId || need.barangLogistikId !== d.barangLogistikId) {
      return jsonError(
        "NEED_MISMATCH",
        "Kebutuhan Bantuan tidak sesuai dengan posko dan barang yang dibeli.",
        409
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const [cashAgg, procAgg] = await Promise.all([
        tx.donasiUang.aggregate({
          where: {
            donasi: { poskoId: scope.poskoId!, statusKonfirmasi: "TERVERIFIKASI" },
          },
          _sum: { nominalUang: true },
        }),
        tx.pengadaan.aggregate({
          where: { poskoId: scope.poskoId! },
          _sum: { totalBiaya: true },
        }),
      ]);
      const balance = (cashAgg._sum.nominalUang ?? 0) - (procAgg._sum.totalBiaya ?? 0);

      if (d.totalBiaya > balance) {
        return {
          error: jsonError(
            "INSUFFICIENT_DONATION_BALANCE",
            "Saldo donasi uang tidak mencukupi untuk pengadaan ini.",
            409
          ),
        };
      }

      const procurement = await tx.pengadaan.create({
        data: {
          poskoId: scope.poskoId!,
          pemasokId: d.pemasokId,
          barangLogistikId: d.barangLogistikId,
          kebutuhanBantuanId: d.kebutuhanBantuanId,
          jumlahDibeli: d.jumlahDibeli,
          totalBiaya: d.totalBiaya,
          nomorNotaPembelian: d.nomorNotaPembelian,
          statusPengirimanBarang: "DIPESAN",
        },
      });

      return { procurement };
    });

    if ("error" in result) return result.error;
    return NextResponse.json({ procurement: result.procurement }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/procurements]", err);
    return jsonError("INTERNAL_ERROR", "Gagal mencatat pengadaan.", 500);
  }
}

export async function PATCH(request: NextRequest) {
  const guard = requireFeature("procurement");
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = PatchProcurementSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const existing = await prisma.pengadaan.findUnique({ where: { id: parsed.data.id } });
    if (!existing) return jsonError("NOT_FOUND", "Data pengadaan tidak ditemukan.", 404);

    const scope = await validatePoskoScope(existing.poskoId);
    if (!scope.ok) return scope.response;

    if (existing.statusPengirimanBarang === "DITERIMA") {
      return jsonError(
        "INVALID_STATUS_TRANSITION",
        "Status pengadaan DITERIMA bersifat final dan tidak dapat diubah.",
        409
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const proc = await tx.pengadaan.update({
        where: { id: existing.id },
        data: { statusPengirimanBarang: parsed.data.statusPengirimanBarang },
      });

      if (parsed.data.statusPengirimanBarang === "DITERIMA") {
        await tx.stok.upsert({
          where: {
            poskoId_barangLogistikId: {
              poskoId: existing.poskoId,
              barangLogistikId: existing.barangLogistikId,
            },
          },
          update: {
            jumlahTersedia: { increment: existing.jumlahDibeli },
            tanggalPemeriksaanTerakhir: new Date(),
          },
          create: {
            poskoId: existing.poskoId,
            barangLogistikId: existing.barangLogistikId,
            jumlahTersedia: existing.jumlahDibeli,
          },
        });

        await syncNeedStatusForStock(tx, existing.poskoId, existing.barangLogistikId);
      }

      return proc;
    });

    return NextResponse.json({ procurement: updated });
  } catch (err) {
    console.error("[PATCH /api/procurements]", err);
    return jsonError("INTERNAL_ERROR", "Gagal memperbarui status pengadaan.", 500);
  }
}
