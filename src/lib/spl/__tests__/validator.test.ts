import { afterEach, describe, expect, it } from "vitest";
import {
  loadProductConfig,
  ProductConfigError,
  resetProductConfigCache,
  validateProductConfig,
} from "../validator";
import type { ProductConfig } from "../types";

const validBase: ProductConfig = {
  id: "test-variant",
  name: "Test Variant",
  tagline: "Test tagline",
  features: {
    cashDonation: false,
    contactPerson: false,
    needsAssessment: false,
    procurement: false,
    expiryTracking: false,
    digitalSignature: false,
    recordRecipient: true,
    vulnerablePriority: false,
    csvExport: false,
    publicPortal: false,
    shelterScale: "SINGLE",
    language: "id",
  },
};

afterEach(() => {
  resetProductConfigCache();
});

describe("FR-CFG-01: SPL Product Config Validator", () => {
  it("meloloskan ketiga konfigurasi resmi di config/products/", () => {
    expect(loadProductConfig("posko-ringkas").id).toBe("posko-ringkas");
    expect(loadProductConfig("posko-terpadu").id).toBe("posko-terpadu");
    expect(loadProductConfig("posko-ngo").id).toBe("posko-ngo");
  });

  it("menolak pelanggaran C1: procurement=true tanpa cashDonation", () => {
    const cfg: ProductConfig = {
      ...validBase,
      features: {
        ...validBase.features,
        procurement: true,
        needsAssessment: true,
        cashDonation: false,
      },
    };
    expect(() => validateProductConfig(cfg)).toThrowError(ProductConfigError);
    expect(() => validateProductConfig(cfg)).toThrowError(/C1/);
  });

  it("menolak pelanggaran C2: procurement=true tanpa needsAssessment", () => {
    const cfg: ProductConfig = {
      ...validBase,
      features: {
        ...validBase.features,
        procurement: true,
        cashDonation: true,
        needsAssessment: false,
      },
    };
    expect(() => validateProductConfig(cfg)).toThrowError(/C2/);
  });

  it("menolak pelanggaran C3: vulnerablePriority=true tanpa needsAssessment", () => {
    const cfg: ProductConfig = {
      ...validBase,
      features: {
        ...validBase.features,
        vulnerablePriority: true,
        needsAssessment: false,
      },
    };
    expect(() => validateProductConfig(cfg)).toThrowError(/C3/);
  });

  it("menolak pelanggaran C4: shelterScale=SINGLE dengan contactPerson=true", () => {
    const cfg: ProductConfig = {
      ...validBase,
      features: {
        ...validBase.features,
        shelterScale: "SINGLE",
        contactPerson: true,
      },
    };
    expect(() => validateProductConfig(cfg)).toThrowError(/C4/);
  });

  it("menolak pelanggaran grup OR: recordRecipient=false dan digitalSignature=false", () => {
    const cfg: ProductConfig = {
      ...validBase,
      features: {
        ...validBase.features,
        recordRecipient: false,
        digitalSignature: false,
      },
    };
    expect(() => validateProductConfig(cfg)).toThrowError(/OR:/);
  });
});
