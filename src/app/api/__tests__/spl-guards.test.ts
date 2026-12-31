import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { resetProductConfigCache } from "@/lib/spl/validator";

const mocks = vi.hoisted(() => ({
  donasiFindUnique: vi.fn(),
  donasiFindMany: vi.fn(),
  donasiUpdate: vi.fn(),
  poskoFindFirst: vi.fn(),
  bencanaFindMany: vi.fn(),
  petugasFindMany: vi.fn(),
  requireAuth: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    donasi: {
      findUnique: mocks.donasiFindUnique,
      findMany: mocks.donasiFindMany,
      update: mocks.donasiUpdate,
    },
    posko: { findFirst: mocks.poskoFindFirst },
    bencana: { findMany: mocks.bencanaFindMany },
    petugas: { findMany: mocks.petugasFindMany },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/auth", () => ({
  requireAuth: mocks.requireAuth,
  hashPassword: vi.fn(),
}));

vi.mock("@/lib/domain-helpers", () => ({
  getAvailableCashBalance: vi.fn().mockResolvedValue(0),
}));

import { GET as getDonations, PATCH as patchDonation } from "@/app/api/donations/route";
import { GET as getDisasters } from "@/app/api/disasters/route";
import { GET as getUsers } from "@/app/api/users/route";

const authOk = { ok: true, session: { userId: "u1", email: "a@b.c", namaLengkap: "A", roles: ["PANITIA"] } };

beforeEach(() => {
  mocks.requireAuth.mockResolvedValue(authOk);
  mocks.poskoFindFirst.mockResolvedValue({ id: "posko-utama" });
  mocks.donasiFindMany.mockResolvedValue([]);
});

afterEach(() => {
  delete process.env.PRODUCT_CONFIG;
  resetProductConfigCache();
  vi.clearAllMocks();
});

describe("posko-ringkas: guard Donasi Uang", () => {
  it("GET /api/donations tidak menampilkan donasi UANG saat cashDonation=false", async () => {
    process.env.PRODUCT_CONFIG = "posko-ringkas";
    resetProductConfigCache();

    const res = await getDonations(new NextRequest("http://localhost/api/donations"));
    expect(res.status).toBe(200);
    const where = mocks.donasiFindMany.mock.calls[0][0].where;
    expect(where).toMatchObject({ poskoId: "posko-utama", jenisDonasi: "BARANG" });
  });

  it("PATCH /api/donations menolak verifikasi donasi UANG dengan 404 FEATURE_DISABLED", async () => {
    process.env.PRODUCT_CONFIG = "posko-ringkas";
    resetProductConfigCache();
    mocks.donasiFindUnique.mockResolvedValue({
      id: "d1",
      jenisDonasi: "UANG",
      statusKonfirmasi: "MENUNGGU_PETUGAS",
      poskoId: "posko-utama",
      barang: null,
      uang: { id: "uang1" },
    });

    const req = new NextRequest("http://localhost/api/donations", {
      method: "PATCH",
      body: JSON.stringify({ id: "d1", aksi: "TERIMA" }),
    });
    const res = await patchDonation(req);
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toBe("FEATURE_DISABLED");
    expect(mocks.donasiUpdate).not.toHaveBeenCalled();
  });

  it("PATCH /api/donations tetap mengizinkan verifikasi donasi UANG pada posko-terpadu", async () => {
    process.env.PRODUCT_CONFIG = "posko-terpadu";
    resetProductConfigCache();
    mocks.donasiFindUnique.mockResolvedValue({
      id: "d1",
      jenisDonasi: "UANG",
      statusKonfirmasi: "MENUNGGU_PETUGAS",
      poskoId: "posko-utama",
      barang: null,
      uang: { id: "uang1" },
    });
    mocks.donasiUpdate.mockResolvedValue({});

    const req = new NextRequest("http://localhost/api/donations", {
      method: "PATCH",
      body: JSON.stringify({ id: "d1", aksi: "TERIMA" }),
    });
    const res = await patchDonation(req);
    expect(res.status).toBe(200);
  });
});

describe("posko-ringkas: cakupan Posko Tunggal pada /api/disasters dan /api/users", () => {
  it("GET /api/disasters hanya memuat posko utama", async () => {
    process.env.PRODUCT_CONFIG = "posko-ringkas";
    resetProductConfigCache();
    mocks.bencanaFindMany.mockResolvedValue([]);

    const res = await getDisasters();
    expect(res.status).toBe(200);
    const where = mocks.bencanaFindMany.mock.calls[0][0].include.posko.where;
    expect(where).toEqual({ id: "posko-utama" });
  });

  it("GET /api/users menyaring peran CONTACT_PERSON dan menyembunyikan akun CP", async () => {
    process.env.PRODUCT_CONFIG = "posko-ringkas";
    resetProductConfigCache();
    mocks.petugasFindMany.mockResolvedValue([
      { id: "u1", namaLengkap: "Panitia", email: "p@x", nomorTelepon: "1", asalKomunitasAtauInstansi: "A", jadwalShift: "Pagi", roles: ["PANITIA"], aktif: true, posko: null, panitia: null, contactPerson: null, relawan: null },
      { id: "u2", namaLengkap: "CP", email: "cp@x", nomorTelepon: "2", asalKomunitasAtauInstansi: "B", jadwalShift: "Siang", roles: ["CONTACT_PERSON"], aktif: true, posko: null, panitia: null, contactPerson: { saluranKomunikasi: "WA", jamSiaga: "8-20", areaLayananDonatur: "Jabar" }, relawan: null },
      { id: "u3", namaLengkap: "Dual", email: "d@x", nomorTelepon: "3", asalKomunitasAtauInstansi: "C", jadwalShift: "Pagi", roles: ["PANITIA", "CONTACT_PERSON"], aktif: true, posko: null, panitia: null, contactPerson: null, relawan: null },
    ]);

    const res = await getUsers();
    expect(res.status).toBe(200);
    const { users } = await res.json();
    expect(users.map((u: { email: string }) => u.email)).toEqual(["p@x", "d@x"]);
    expect(users[1].roles).toEqual(["PANITIA"]);
    expect(users[1].saluranKomunikasi).toBeNull();
  });
});
