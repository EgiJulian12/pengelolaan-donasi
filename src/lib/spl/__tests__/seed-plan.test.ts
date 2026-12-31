import { describe, expect, it } from "vitest";
import { buildSeedPlan } from "../../../../prisma/seed-plan";
import { loadProductConfig } from "../validator";

describe("Seed sadar-produk SPL", () => {
  it("posko-ringkas tidak membuat posko lapangan, akun ContactPerson, maupun donasi uang", () => {
    const plan = buildSeedPlan(loadProductConfig("posko-ringkas"));
    expect(plan.secondaryShelter).toBe(false);
    expect(plan.contactPerson).toBe(false);
    expect(plan.cashDonation).toBe(false);
    expect(plan.needsAssessment).toBe(false);
    expect(plan.procurement).toBe(false);
    expect(plan.expiryTracking).toBe(false);
  });

  it("posko-terpadu membuat seluruh data fitur variabel", () => {
    const plan = buildSeedPlan(loadProductConfig("posko-terpadu"));
    expect(plan.secondaryShelter).toBe(true);
    expect(plan.contactPerson).toBe(true);
    expect(plan.cashDonation).toBe(true);
    expect(plan.needsAssessment).toBe(true);
    expect(plan.procurement).toBe(true);
    expect(plan.expiryTracking).toBe(true);
  });

  it("posko-ngo memakai bahasa Inggris tanpa ContactPerson", () => {
    const config = loadProductConfig("posko-ngo");
    const plan = buildSeedPlan(config);
    expect(config.features.language).toBe("en");
    expect(plan.contactPerson).toBe(false);
    expect(plan.cashDonation).toBe(true);
    expect(plan.secondaryShelter).toBe(false);
  });
});
