// FR-CFG-03 — kamus bahasa Indonesia/Inggris (status implementasi: Sebagian, diterapkan pada navigasi & label umum).
import type { Language } from "@/lib/spl/types";

const dictionaries = {
  id: {
    common: {
      loading: "Memuat konfigurasi posko...",
      activeProduct: "Varian Produk Aktif",
      logout: "Keluar",
    },
    nav: {
      dashboard: "Dashboard",
      disasters: "Bencana & Posko",
      refugees: "Data Pengungsi",
      needs: "Kebutuhan Bantuan",
      donations: "Penerimaan Donasi",
      inventory: "Stok & Katalog",
      procurements: "Pengadaan & Pemasok",
      distributions: "Distribusi Bantuan",
      users: "Petugas & Laporan",
      publicPortal: "Portal Publik",
    },
  },
  en: {
    common: {
      loading: "Loading shelter configuration...",
      activeProduct: "Active Product Variant",
      logout: "Sign Out",
    },
    nav: {
      dashboard: "Dashboard",
      disasters: "Disasters & Shelters",
      refugees: "Refugees",
      needs: "Aid Needs",
      donations: "Donations",
      inventory: "Inventory & Catalog",
      procurements: "Procurements",
      distributions: "Distributions",
      users: "Staff & Reports",
      publicPortal: "Public Portal",
    },
  },
} as const;

export function getDictionary(lang: Language) {
  return dictionaries[lang] ?? dictionaries.id;
}
