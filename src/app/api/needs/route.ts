import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/spl/guards";
import { requireAuth } from "@/lib/auth";
import { resolvePoskoScope, validatePoskoScope } from "@/lib/spl/scope";
import { handleZodError, jsonError } from "@/lib/api-response";

const CreateNeedSchema = z.object({
  poskoId: z.string().min(1),
  barangLogistikId: z.string().min(1),
  jumlahDibutuhkan: z.number().int().positive(),
  tingkatPrioritas: z.enum(["KRITIS", "TINGGI", "SEDANG", "RENDAH"]),
});

const PatchNeedSchema = z.object({
  id: z.string().min(1),
  statusPemenuhan: z.enum(["BELUM_TERPENUHI", "TERPENUHI_SEBAGIAN", "TERPENUHI"]).optional(),
  tingkatPrioritas: z.enum(["KRITIS", "TINGGI", "SEDANG", "RENDAH"]).optional(),
  jumlahDibutuhkan: z.number().int().positive().optional(),
});

export async function GET(request: NextRequest) {
  const guard = requireFeature("needsAssessment");
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA", "CONTACT_PERSON"]);
  if (!auth.ok) return auth.response;

  const scope = await resolvePoskoScope(request.nextUrl.searchParams.get("poskoId"));
  if (!scope.ok) return scope.response;

  const needs = await prisma.kebutuhanBantuan.findMany({
    where: scope.poskoId ? { poskoId: scope.poskoId } : undefined,
    orderBy: { tanggalIdentifikasi: "desc" },
    include: {
      posko: { select: { id: true, namaPosko: true } },
      barangLogistik: { select: { id: true, namaBarang: true, satuanDasar: true } },
    },
  });

  return NextResponse.json({ needs });
}

export async function POST(request: NextRequest) {
  const guard = requireFeature("needsAssessment");
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA", "CONTACT_PERSON"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = CreateNeedSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const scope = await validatePoskoScope(parsed.data.poskoId);
    if (!scope.ok) return scope.response;

    const need = await prisma.kebutuhanBantuan.create({
      data: {
        poskoId: scope.poskoId!,
        barangLogistikId: parsed.data.barangLogistikId,
        jumlahDibutuhkan: parsed.data.jumlahDibutuhkan,
        tingkatPrioritas: parsed.data.tingkatPrioritas,
      },
    });

    return NextResponse.json({ need }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/needs]", err);
    return jsonError("INTERNAL_ERROR", "Gagal menambahkan kebutuhan bantuan.", 500);
  }
}

export async function PATCH(request: NextRequest) {
  const guard = requireFeature("needsAssessment");
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA", "CONTACT_PERSON"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = PatchNeedSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const existing = await prisma.kebutuhanBantuan.findUnique({ where: { id: parsed.data.id } });
    if (!existing) return jsonError("NOT_FOUND", "Data kebutuhan tidak ditemukan.", 404);

    const scope = await validatePoskoScope(existing.poskoId);
    if (!scope.ok) return scope.response;

    const need = await prisma.kebutuhanBantuan.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.statusPemenuhan ? { statusPemenuhan: parsed.data.statusPemenuhan } : {}),
        ...(parsed.data.tingkatPrioritas ? { tingkatPrioritas: parsed.data.tingkatPrioritas } : {}),
        ...(parsed.data.jumlahDibutuhkan ? { jumlahDibutuhkan: parsed.data.jumlahDibutuhkan } : {}),
      },
    });

    return NextResponse.json({ need });
  } catch (err) {
    console.error("[PATCH /api/needs]", err);
    return jsonError("INTERNAL_ERROR", "Gagal memperbarui status kebutuhan.", 500);
  }
}
