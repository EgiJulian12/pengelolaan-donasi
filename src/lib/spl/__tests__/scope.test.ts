import { afterEach, describe, expect, it, vi } from "vitest";
import { resetProductConfigCache } from "../validator";

const { findFirst } = vi.hoisted(() => ({ findFirst: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { posko: { findFirst } } }));

import { resolvePoskoScope, validatePoskoScope } from "../scope";

afterEach(() => {
  delete process.env.PRODUCT_CONFIG;
  resetProductConfigCache();
  findFirst.mockReset();
});

describe("FR-POS-02: pembatasan cakupan Posko Tunggal", () => {
  it("mengizinkan posko utama dan menolak posko lain dengan 409 SHELTER_SCOPE_VIOLATION", async () => {
    process.env.PRODUCT_CONFIG = "posko-ringkas";
    resetProductConfigCache();
    findFirst.mockResolvedValue({ id: "posko-utama" });

    const allowed = await resolvePoskoScope("posko-utama");
    expect(allowed.ok).toBe(true);
    if (allowed.ok) {
      expect(allowed.poskoId).toBe("posko-utama");
      expect(allowed.isSingle).toBe(true);
    }

    const rejected = await resolvePoskoScope("posko-lain");
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) {
      expect(rejected.response.status).toBe(409);
      const body = await rejected.response.json();
      expect(body.error).toBe("SHELTER_SCOPE_VIOLATION");
    }

    const rejectedWrite = await validatePoskoScope("posko-lain");
    expect(rejectedWrite.ok).toBe(false);
    if (!rejectedWrite.ok) {
      expect(rejectedWrite.response.status).toBe(409);
    }
  });
});

describe("FR-POS-03: Multi-Posko", () => {
  it("mengizinkan akses ke posko mana pun saat shelterScale = MULTI", async () => {
    process.env.PRODUCT_CONFIG = "posko-terpadu";
    resetProductConfigCache();

    const result = await resolvePoskoScope("posko-lain");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.poskoId).toBe("posko-lain");
      expect(result.isSingle).toBe(false);
    }
    expect(findFirst).not.toHaveBeenCalled();
  });
});
