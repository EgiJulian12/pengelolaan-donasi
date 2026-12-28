import { describe, expect, it } from "vitest";
import { getDictionary } from "@/lib/i18n";

describe("FR-CFG-03: kamus bahasa antarmuka", () => {
  it("menyediakan label Bahasa Indonesia dan Bahasa Inggris untuk navigasi dan label umum", () => {
    const id = getDictionary("id");
    const en = getDictionary("en");

    expect(id.nav.dashboard).toBe("Dashboard");
    expect(id.nav.disasters).toBe("Bencana & Posko");
    expect(id.common.logout).toBe("Keluar");

    expect(en.nav.disasters).toBe("Disasters & Shelters");
    expect(en.nav.users).toBe("Staff & Reports");
    expect(en.common.logout).toBe("Sign Out");
  });
});
