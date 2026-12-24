import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { configGuard } from "@/lib/spl/guards";
import { requireAuth } from "@/lib/auth";
import { resolvePoskoScope } from "@/lib/spl/scope";
import { computeExpiryStatus } from "@/lib/domain-helpers";
import { handleZodError, jsonError } from "@/lib/api-response";

const CreateItemSchema = z.object({
  namaBarang: z.string().min(2),
  kategoriBarang: z.string().min(2),
  satuanDasar: z.string().min(1),
  apakahMudahKedaluwarsa: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const scope = await resolvePoskoScope(request.nextUrl.searchParams.get("poskoId"));
  if (!scope.ok) return scope.response;

  const expiryEnabled = guard.config.features.expiryTracking;

  const [rawStocks, catalog] = await Promise.all([
    prisma.stok.findMany({
      where: scope.poskoId ? { poskoId: scope.poskoId } : undefined,
      orderBy: [{ posko: { namaPosko: "asc" } }, { barangLogistik: { namaBarang: "asc" } }],
      include: {
        barangLogistik: true,
        posko: { select: { id: true, namaPosko: true } },
      },
    }),
    prisma.barangLogistik.findMany({
      orderBy: { namaBarang: "asc" },
    }),
  ]);

  const stocks = rawStocks.map((s) => ({
    ...s,
    expiryStatus: computeExpiryStatus(s.tanggalKedaluwarsaTerdekat, expiryEnabled),
  }));

  return NextResponse.json({ stocks, catalog });
}

export async function POST(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = CreateItemSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const expiryEnabled = guard.config.features.expiryTracking;
    const item = await prisma.barangLogistik.create({
      data: {
        namaBarang: parsed.data.namaBarang,
        kategoriBarang: parsed.data.kategoriBarang,
        satuanDasar: parsed.data.satuanDasar,
        apakahMudahKedaluwarsa: expiryEnabled ? Boolean(parsed.data.apakahMudahKedaluwarsa) : false,
      },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/items]", err);
    return jsonError("INTERNAL_ERROR", "Gagal menambahkan jenis barang logistik.", 500);
  }
}
