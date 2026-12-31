import type { ProductConfig } from "../src/lib/spl/types";

/**
 * Rencana data seed yang mengikuti konfigurasi produk SPL.
 * Varian dengan fitur nonaktif tidak boleh menerima data yang hanya bermakna
 * bagi fitur tersebut (mis. posko lapangan, akun ContactPerson, donasi uang).
 */
export interface SeedPlan {
  configId: string;
  secondaryShelter: boolean;
  contactPerson: boolean;
  cashDonation: boolean;
  needsAssessment: boolean;
  procurement: boolean;
  expiryTracking: boolean;
}

export function buildSeedPlan(config: ProductConfig): SeedPlan {
  const f = config.features;
  return {
    configId: config.id,
    secondaryShelter: f.shelterScale === "MULTI",
    contactPerson: f.contactPerson,
    cashDonation: f.cashDonation,
    needsAssessment: f.needsAssessment,
    procurement: f.procurement,
    expiryTracking: f.expiryTracking,
  };
}
