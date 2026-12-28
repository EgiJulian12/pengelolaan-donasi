// FR-CFG-01 & FR-CFG-02 — configGuard (500 INVALID_PRODUCT_CONFIG) dan requireFeature (404 FEATURE_DISABLED).
import { NextResponse } from "next/server";
import type { BooleanFeatureKey, ProductConfig } from "./types";
import { getProductConfig, ProductConfigError } from "./validator";

type GuardResult =
  | { ok: true; config: ProductConfig }
  | { ok: false; response: NextResponse };

/**
 * Memastikan konfigurasi produk SPL valid sebelum memproses request API.
 */
export function configGuard(): GuardResult {
  try {
    const config = getProductConfig();
    return { ok: true, config };
  } catch (err) {
    const message =
      err instanceof ProductConfigError
        ? err.message
        : "Konfigurasi produk SPL gagal dimuat.";
    return {
      ok: false,
      response: NextResponse.json(
        { error: "INVALID_PRODUCT_CONFIG", message },
        { status: 500 }
      ),
    };
  }
}

/**
 * Memastikan fitur opsional tertentu aktif pada konfigurasi produk berjalan.
 */
export function requireFeature(feature: BooleanFeatureKey): GuardResult {
  const guard = configGuard();
  if (!guard.ok) return guard;

  if (!guard.config.features[feature]) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "FEATURE_DISABLED",
          message: `Fitur "${feature}" tidak aktif pada konfigurasi produk "${guard.config.id}".`,
        },
        { status: 404 }
      ),
    };
  }

  return guard;
}
