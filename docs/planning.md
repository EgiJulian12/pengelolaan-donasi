# Rencana Pengembangan & Pembagian Tugas — PoskoLog

## 1. Tim Pengembang

| NIM | Nama Anggota | Peran Utama | Tanggung Jawab |
| :--- | :--- | :--- | :--- |
| `10223035` | **Egi Julian** | Frontend & UI/UX Engineer | Desain antarmuka modern (Tailwind CSS + shadcn/ui), animasi Framer Motion, grafik Recharts, kanvas tanda tangan digital, dan integrasi halaman dengan `/api/config`. |
| `10223087` | **Ahmad Fawazi** | Backend & Database Engineer | Skema Prisma (18 entitas domain), validator konfigurasi SPL (`FR-CFG-01`), REST API `/api/*`, autentikasi/otorisasi peran, transaksi stok & pengadaan, dan seed data. |
| `10223102` | **Akmal Nursalim** | System Analyst, SRS & QA | Penyusunan dokumen `SRS.md`/`SRS.pdf`, model variabilitas, matriks keterlacakan, pengujian otomatis Vitest, dokumentasi `docs/`, dan verifikasi deployment 2 produk live. |

---

## 2. Rencana Iterasi

| Iterasi | Target Utama | ID Kebutuhan Terkait | Status |
| :--- | :--- | :--- | :--- |
| **Iterasi 1** | Inisialisasi proyek Next.js, skema Prisma, pemuat & validator SPL (`config/products/*.json`), sistem login & RBAC. | `FR-CFG-01`, `FR-CFG-02`, `FR-USR-01`, `FR-USR-02` | Selesai di Phase 3 |
| **Iterasi 2** | Implementasi fitur Inti: Bencana, Wilayah, Posko, Pengungsi, BarangLogistik, Stok, DonasiBarang, Distribusi dasar, Dashboard. | `FR-POS-01..02`, `FR-REF-01`, `FR-LOG-01`, `FR-DON-01`, `FR-DST-01`, `FR-REP-01` | Selesai di Phase 3 |
| **Iterasi 3** | Implementasi fitur Variabel: Multi-Posko, DonasiUang, ContactPerson, KebutuhanBantuan, Pengadaan & Pemasok, Kedaluwarsa, TTD Digital, Prioritas Rentan, Ekspor CSV, Portal Publik, Bahasa ID/EN. | `FR-POS-03`, `FR-REF-02..03`, `FR-DON-02..03`, `FR-LOG-02`, `FR-PRO-01..02`, `FR-DST-02`, `FR-REP-02`, `FR-PUB-01`, `FR-CFG-03` | Selesai di Phase 4 |
| **Iterasi 4** | Pengujian otomatis Vitest, deployment 2 konfigurasi produk live (`posko-ringkas` & `posko-terpadu`), dokumentasi penggunaan AI & README. | `NFR-01` s.d. `NFR-09` | Selesai di Phase 5 |
