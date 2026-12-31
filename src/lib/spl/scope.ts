// FR-POS-02 & FR-POS-03 — pembatasan cakupan posko pada mode Posko Tunggal dan Multi-Posko.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getProductConfig } from "./validator";

export async function getPrimaryPoskoId(): Promise<string | null> {
  const primary = await prisma.posko.findFirst({
    orderBy: [{ tanggalDidirikan: "asc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  return primary?.id ?? null;
}

type ScopeResult =
  | { ok: true; poskoId?: string; isSingle: boolean }
  | { ok: false; response: NextResponse };

/**
 * Membatasi query GET ke posko utama saat shelterScale = SINGLE.
 */
export async function resolvePoskoScope(requestedPoskoId?: string | null): Promise<ScopeResult> {
  const config = getProductConfig();
  if (config.features.shelterScale === "MULTI") {
    return { ok: true, poskoId: requestedPoskoId || undefined, isSingle: false };
  }

  const primaryId = await getPrimaryPoskoId();
  if (requestedPoskoId && primaryId && requestedPoskoId !== primaryId) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "SHELTER_SCOPE_VIOLATION",
          message: "Mode Posko Tunggal hanya mengizinkan akses ke posko utama.",
        },
        { status: 409 }
      ),
    };
  }

  return { ok: true, poskoId: primaryId ?? undefined, isSingle: true };
}

/**
 * Memvalidasi mutasi POST/PATCH agar tidak menyasar posko lain pada mode SINGLE.
 */
export async function validatePoskoScope(poskoId: string): Promise<ScopeResult> {
  const config = getProductConfig();
  if (config.features.shelterScale === "MULTI") {
    return { ok: true, poskoId, isSingle: false };
  }

  const primaryId = await getPrimaryPoskoId();
  if (primaryId && poskoId !== primaryId) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "SHELTER_SCOPE_VIOLATION",
          message: "Mode Posko Tunggal hanya mengizinkan operasi pada posko utama.",
        },
        { status: 409 }
      ),
    };
  }

  return { ok: true, poskoId: primaryId ?? poskoId, isSingle: true };
}
