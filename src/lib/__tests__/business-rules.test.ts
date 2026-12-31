import { afterEach, describe, expect, it, vi } from "vitest";
import { configGuard, requireFeature } from "@/lib/spl/guards";
import { resetProductConfigCache } from "@/lib/spl/validator";
import { filterEffectiveRoles } from "@/lib/auth";
import { computeExpiryStatus } from "@/lib/domain-helpers";
import { syncNeedStatusForStock } from "@/lib/needs-sync";

afterEach(() => {
  delete process.env.PRODUCT_CONFIG;
  resetProductConfigCache();
});

describe("FR-CFG-02: Feature Guard & Role Filtering", () => {
  it("mengembalikan 404 FEATURE_DISABLED saat procurement diakses di posko-ringkas", () => {
    process.env.PRODUCT_CONFIG = "posko-ringkas";
    resetProductConfigCache();

    const res = requireFeature("procurement");
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.response.status).toBe(404);
    }
  });

  it("mengizinkan procurement saat PRODUCT_CONFIG=posko-terpadu", () => {
    process.env.PRODUCT_CONFIG = "posko-terpadu";
    resetProductConfigCache();

    const res = requireFeature("procurement");
    expect(res.ok).toBe(true);
  });

  it("mengembalikan 500 INVALID_PRODUCT_CONFIG saat konfigurasi produk tidak ditemukan (FR-CFG-01)", async () => {
    process.env.PRODUCT_CONFIG = "konfigurasi-tidak-ada";
    resetProductConfigCache();

    const res = configGuard();
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.response.status).toBe(500);
      const body = await res.response.json();
      expect(body.error).toBe("INVALID_PRODUCT_CONFIG");
    }
  });

  it("memfilter peran CONTACT_PERSON saat fitur contactPerson nonaktif (FR-DON-03)", () => {
    process.env.PRODUCT_CONFIG = "posko-ringkas";
    resetProductConfigCache();

    expect(filterEffectiveRoles(["PANITIA", "CONTACT_PERSON", "RELAWAN"])).toEqual([
      "PANITIA",
      "RELAWAN",
    ]);
  });
});

describe("FR-LOG-02: Pemantauan Kedaluwarsa", () => {
  it("menghitung status KEDALUWARSA, MENDEKATI (<=14 hari), dan AMAN dengan benar", () => {
    const past = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    const soon = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const safe = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);

    expect(computeExpiryStatus(past, true)).toBe("KEDALUWARSA");
    expect(computeExpiryStatus(soon, true)).toBe("MENDEKATI");
    expect(computeExpiryStatus(safe, true)).toBe("AMAN");
    expect(computeExpiryStatus(soon, false)).toBeNull();
  });
});

describe("SRS §3.3 #5: Sinkronisasi Status Kebutuhan Bantuan", () => {
  it("menaikkan status BELUM_TERPENUHI ke TERPENUHI_SEBAGIAN lalu TERPENUHI", async () => {
    process.env.PRODUCT_CONFIG = "posko-terpadu";
    resetProductConfigCache();

    const updateMock = vi.fn();
    const tx = {
      stok: {
        findUnique: vi.fn().mockResolvedValue({ jumlahTersedia: 15 }),
      },
      kebutuhanBantuan: {
        findMany: vi.fn().mockResolvedValue([
          { id: "n1", jumlahDibutuhkan: 20, statusPemenuhan: "BELUM_TERPENUHI" },
          { id: "n2", jumlahDibutuhkan: 10, statusPemenuhan: "TERPENUHI_SEBAGIAN" },
        ]),
        update: updateMock,
      },
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await syncNeedStatusForStock(tx as any, "p1", "b1");

    expect(updateMock).toHaveBeenCalledWith({
      where: { id: "n1" },
      data: { statusPemenuhan: "TERPENUHI_SEBAGIAN" },
    });
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: "n2" },
      data: { statusPemenuhan: "TERPENUHI" },
    });
  });
});
