import { afterEach, describe, expect, it, vi } from "vitest";

const { donasiUangAggregate, pengadaanAggregate } = vi.hoisted(() => ({
  donasiUangAggregate: vi.fn(),
  pengadaanAggregate: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    donasiUang: { aggregate: donasiUangAggregate },
    pengadaan: { aggregate: pengadaanAggregate },
  },
}));

import { getAvailableCashBalance } from "@/lib/domain-helpers";

afterEach(() => {
  donasiUangAggregate.mockReset();
  pengadaanAggregate.mockReset();
});

describe("FR-DON-02 & FR-PRO-01: saldo donasi uang tersedia", () => {
  it("hanya menghitung DonasiUang berstatus TERVERIFIKASI dan mengurangkan total pengadaan", async () => {
    donasiUangAggregate.mockResolvedValue({ _sum: { nominalUang: 2_000_000 } });
    pengadaanAggregate.mockResolvedValue({ _sum: { totalBiaya: 500_000 } });

    await expect(getAvailableCashBalance("posko-1")).resolves.toBe(1_500_000);

    expect(donasiUangAggregate).toHaveBeenCalledWith({
      where: { donasi: { statusKonfirmasi: "TERVERIFIKASI", poskoId: "posko-1" } },
      _sum: { nominalUang: true },
    });
    expect(pengadaanAggregate).toHaveBeenCalledWith({
      where: { poskoId: "posko-1" },
      _sum: { totalBiaya: true },
    });
  });

  it("mengembalikan 0 saat belum ada donasi uang maupun pengadaan", async () => {
    donasiUangAggregate.mockResolvedValue({ _sum: { nominalUang: null } });
    pengadaanAggregate.mockResolvedValue({ _sum: { totalBiaya: null } });

    await expect(getAvailableCashBalance()).resolves.toBe(0);
  });
});
