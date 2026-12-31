# Rencana Pengembangan & Pembagian Tugas — PoskoLog

## 1. Tim Pengembang

| NIM | Nama Anggota | Peran Utama | Tanggung Jawab |
| :--- | :--- | :--- | :--- |
| `10223035` | **Egi Julian** | Frontend & UI/UX Engineer | Desain antarmuka modern (Tailwind CSS + komponen kustom), animasi Framer Motion, grafik Recharts, peta radar interaktif, kanvas tanda tangan digital, dan integrasi halaman dengan `/api/config`. |
| `10223087` | **Ahmad Fawazi** | Backend & Database Engineer | Skema Prisma (18 entitas domain, 10 enumerasi), validator konfigurasi SPL (`FR-CFG-01`), REST API `/api/*`, autentikasi/otorisasi peran, transaksi stok & pengadaan, seed sadar-produk, dan pengujian API. |
| `10223102` | **Akmal Nursalim** | System Analyst, SRS & QA | Penyusunan dokumen `SRS.md`/`SRS.pdf`, model variabilitas, matriks keterlacakan, pengujian otomatis Vitest, dokumentasi `docs/`, dan verifikasi deployment 2 produk live. |

---

## 2. Rencana Iterasi

| Iterasi | Target Utama | ID Kebutuhan Terkait | Status |
| :--- | :--- | :--- | :--- |
| **Iterasi 1** | Inisialisasi proyek Next.js, skema Prisma, pemuat & validator SPL (`config/products/*.json`), sistem login & RBAC. | `FR-CFG-01`, `FR-CFG-02`, `FR-USR-01`, `FR-USR-02` | Selesai di Phase 3 |
| **Iterasi 2** | Implementasi fitur Inti: Bencana, Wilayah, Posko, Pengungsi, BarangLogistik, Stok, DonasiBarang, Distribusi dasar, Dashboard. | `FR-POS-01..02`, `FR-REF-01`, `FR-LOG-01`, `FR-DON-01`, `FR-DST-01`, `FR-REP-01` | Selesai di Phase 3 |
| **Iterasi 3** | Implementasi fitur Variabel: Multi-Posko, DonasiUang, ContactPerson, KebutuhanBantuan, Pengadaan & Pemasok, Kedaluwarsa, TTD Digital, Prioritas Rentan, Ekspor CSV, Portal Publik, Bahasa ID/EN. | `FR-POS-03`, `FR-REF-02..03`, `FR-DON-02..03`, `FR-LOG-02`, `FR-PRO-01..02`, `FR-DST-02`, `FR-REP-02`, `FR-PUB-01`, `FR-CFG-03` | Selesai di Phase 4 |
| **Iterasi 4** | Pengujian otomatis Vitest, dokumentasi penggunaan AI, README, dan deployment 2 konfigurasi produk live (`posko-ringkas` & `posko-terpadu`). | `NFR-01` s.d. `NFR-09` | Pengujian & dokumentasi selesai; **kedua produk live** di https://poskolog-ringkas.vercel.app/ dan https://posko-terpadu.vercel.app/. Pemisahan database dan `AUTH_SECRET` per proyek diatur sesuai bagian *Deployment ke Vercel* pada README. |

---

## 3. Progres yang Dicapai

Bagian ini merangkum kemajuan aktual per tanggal 31 Desember 2026 beserta bukti yang dapat ditelusuri di repositori.

| Anggota | Lingkup Pekerjaan | Bukti Progres |
| :--- | :--- | :--- |
| **Egi Julian (10223035)** | Frontend & UI/UX: peta interaktif bencana, halaman login dan dashboard, portal transparansi publik, alur donasi publik (barang dan uang), komponen animasi dan tanda tangan digital. | Berkas di `src/app/`, `src/components/`, dan `public/`; riwayat commit `77dcc20`, `654d870`, `0abe4bd`. |
| **Ahmad Fawazi (10223087)** | Backend & database: skema Prisma 18 entitas dan 10 enumerasi, seed data sadar-produk (`prisma/seed-plan.ts`), modul SPL (validator, guard, cakupan posko), autentikasi/RBAC, 17 kelompok endpoint REST API, pengujian Vitest, dokumentasi backend. | Berkas di `prisma/`, `src/lib/`, `src/app/api/`, `docs/backend/`; riwayat commit `8a21c94`, `0efd880`, `eb27f79`, `71a0e98`. |
| **Akmal Nursalim (10223102)** | System Analyst, SRS & QA: penyusunan SRS dan matriks keterlacakan, perencanaan model variabilitas, skenario pengujian manual, serta dokumentasi penggunaan AI. | `docs/SRS.md`, `docs/penggunaan-ai.md`, `docs/planning.md`, `docs/keterlacakan.md`, `docs/qa-checklist.md`; **catatan:** kontribusi perlu dicatat melalui commit atas akun GitHub Akmal sendiri agar riwayat commit menunjukkan kontribusi setiap anggota. |

### Catatan Status

1. **Deployment:** dua konfigurasi produk (`posko-ringkas` dan `posko-terpadu`) sudah live di dua URL publik terpisah: https://poskolog-ringkas.vercel.app/ (P1) dan https://posko-terpadu.vercel.app/ (P2). Keduanya adalah dua proyek Vercel dari repositori yang sama; setiap proyek wajib memakai `PRODUCT_CONFIG` masing-masing, database PostgreSQL (Neon) sendiri, dan `AUTH_SECRET` acak yang berbeda.
2. **Cakupan implementasi:** seluruh kebutuhan Inti dan fitur variabel telah diimplementasikan; `FR-CFG-03` (Bahasa Antarmuka) baru diterapkan sebagian pada navigasi dan label umum.
3. **Pengujian:** `npm test` menjalankan **25 pengujian Vitest dalam 7 berkas** untuk validator SPL, *feature guard*, cakupan posko tunggal, kamus bahasa, pemantauan kedaluwarsa, saldo donasi uang, sinkronisasi status kebutuhan bantuan, rencana seed sadar-produk, dan guard API (donasi uang, cakupan posko tunggal, filter peran ContactPerson).
4. **Pembaruan 31 Desember 2026:** seed kini mengikuti `PRODUCT_CONFIG`; guard donasi uang (`PATCH`/`GET /api/donations`), cakupan posko tunggal pada `/api/disasters`, filter peran `CONTACT_PERSON` pada `/api/users`, serta beranda tanpa data *mock* telah ditambahkan. Langkah deployment dan pemisahan database didokumentasikan di `README.md`.
