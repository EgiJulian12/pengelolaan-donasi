# Matriks Keterlacakan ID Kebutuhan — PoskoLog

Dokumen ini memetakan setiap ID kebutuhan pada [`docs/SRS.md`](SRS.md) ke berkas implementasi, pengujian otomatis, dan bukti pendukung di repositori. Pemetaan ini melengkapi matriks keterlacakan pada SRS Bagian 8 dan memenuhi ketentuan keterlacakan Tugas 2 (ID kebutuhan dipakai juga di repositori).

**Status per 31 Desember 2026:** Seluruh ID kebutuhan Inti dan fitur variabel telah memiliki implementasi. Pengujian otomatis mencakup 25 pengujian Vitest dalam 7 berkas. `NFR-09` sudah diverifikasi melalui dua URL live: https://poskolog-ringkas.vercel.app/ (P1) dan https://posko-terpadu.vercel.app/ (P2). ID yang belum tercantum pada nama pengujian ditandai pada komentar berkas implementasi terkait.

## 1. Kebutuhan Fungsional (FR)

| ID | Kebutuhan Singkat | Implementasi Utama | Pengujian / Bukti |
| :--- | :--- | :--- | :--- |
| `FR-POS-01` | Kelola Bencana & Wilayah | `src/app/api/disasters/route.ts`, `src/app/dashboard/shelters/page.tsx` | Komentar ID pada `src/app/api/disasters/route.ts` |
| `FR-POS-02` | Mode Posko Tunggal | `src/lib/spl/scope.ts`, `src/app/api/shelters/route.ts` | `src/lib/spl/__tests__/scope.test.ts` |
| `FR-POS-03` | Mode Multi-Posko | `src/lib/spl/scope.ts`, `src/app/api/shelters/route.ts`, `src/app/dashboard/shelters/page.tsx` | `src/lib/spl/__tests__/scope.test.ts` |
| `FR-REF-01` | Pendataan Pengungsi | `src/app/api/refugees/route.ts`, `src/app/dashboard/refugees/page.tsx` | Komentar ID pada `src/app/api/refugees/route.ts` |
| `FR-REF-02` | Identifikasi Kebutuhan Bantuan | `src/app/api/needs/route.ts`, `src/lib/needs-sync.ts`, `src/app/dashboard/needs/page.tsx` | `src/lib/__tests__/business-rules.test.ts` (sinkronisasi status) |
| `FR-REF-03` | Prioritas Kelompok Rentan | `src/app/api/refugees/route.ts`, `src/app/api/distributions/route.ts` | Komentar ID pada `src/app/api/refugees/route.ts` |
| `FR-DON-01` | Penerimaan Donasi Barang & Verifikasi (termasuk verifikasi pengajuan donasi publik `aksi = TERIMA`/`TOLAK`) | `src/app/api/donations/route.ts`, `src/app/dashboard/donations/page.tsx` | Komentar ID pada `src/app/api/donations/route.ts` |
| `FR-DON-02` | Penerimaan Donasi Uang (termasuk guard `cashDonation` pada `PATCH`/`GET` donasi) | `src/app/api/donations/route.ts`, `src/lib/domain-helpers.ts` | `src/lib/__tests__/domain-helpers.test.ts` (saldo donasi terverifikasi), `src/app/api/__tests__/spl-guards.test.ts` (guard donasi uang pada P1) |
| `FR-DON-03` | Narahubung (ContactPerson) | `src/lib/auth.ts` (`filterEffectiveRoles`), `src/app/api/users/route.ts`, `src/app/api/public/overview/route.ts` | `src/lib/__tests__/business-rules.test.ts` |
| `FR-LOG-01` | Katalog Barang & Stok | `src/app/api/items/route.ts`, `src/app/dashboard/inventory/page.tsx` | Komentar ID pada `src/app/dashboard/inventory/page.tsx` |
| `FR-LOG-02` | Pemantauan Kedaluwarsa | `src/lib/domain-helpers.ts` (`computeExpiryStatus`), `src/app/api/items/route.ts` | `src/lib/__tests__/business-rules.test.ts` |
| `FR-PRO-01` | Pengadaan & Pemasok (validasi saldo & kebutuhan) | `src/app/api/procurements/route.ts`, `src/lib/domain-helpers.ts` | `src/lib/__tests__/domain-helpers.test.ts`, komentar ID pada `src/app/api/procurements/route.ts` |
| `FR-PRO-02` | Penerimaan Pengadaan menambah stok (final) | `src/app/api/procurements/route.ts` | Komentar ID pada `src/app/api/procurements/route.ts` |
| `FR-DST-01` | Distribusi & pengurangan stok | `src/app/api/distributions/route.ts`, `src/app/dashboard/distributions/page.tsx` | Komentar ID pada `src/app/api/distributions/route.ts` |
| `FR-DST-02` | Tanda Tangan Digital | `src/app/api/distributions/route.ts`, `src/components/ui/signature-pad.tsx` | Komentar ID pada `src/app/api/distributions/route.ts` |
| `FR-REP-01` | Ringkasan Dashboard Logistik | `src/app/api/reports/summary/route.ts`, `src/app/dashboard/page.tsx` | Komentar ID pada `src/app/dashboard/page.tsx` |
| `FR-REP-02` | Ekspor Laporan CSV | `src/app/api/reports/export.csv/route.ts` | Komentar ID pada `src/app/api/reports/export.csv/route.ts` |
| `FR-PUB-01` | Portal Transparansi Publik & Donasi Publik (pengajuan `POST`, lacak status `GET ?receiptNo=`, konfirmasi/batal `PATCH`) | `src/app/api/public/overview/route.ts`, `src/app/api/public/donate/route.ts`, `src/app/page.tsx`, `src/app/portal/page.tsx`, `src/components/public-donate-flow.tsx` | Komentar ID pada `src/app/api/public/*/route.ts` |
| `FR-USR-01` | Manajemen Akun Petugas | `src/app/api/users/route.ts`, `src/app/dashboard/users/page.tsx` | Komentar ID pada `src/app/dashboard/users/page.tsx` |
| `FR-USR-02` | Otorisasi peran pada halaman & API | `src/lib/auth.ts`, `src/middleware.ts` | Komentar ID pada `src/lib/auth.ts` |
| `FR-CFG-01` | Validasi konfigurasi produk saat startup/request | `src/lib/spl/validator.ts`, `src/instrumentation.ts`, `src/lib/spl/guards.ts` | `src/lib/spl/__tests__/validator.test.ts`, `src/lib/__tests__/business-rules.test.ts` |
| `FR-CFG-02` | Feature guard UI & API | `src/lib/spl/guards.ts`, `src/components/spl-provider.tsx`, `src/components/layout/app-shell.tsx`, `src/app/api/donations/route.ts`, `src/app/api/users/route.ts`, `src/app/api/disasters/route.ts` | `src/lib/__tests__/business-rules.test.ts`, `src/app/api/__tests__/spl-guards.test.ts` |
| `FR-CFG-03` | Bahasa antarmuka (ID/EN) — **status: Sebagian** | `src/lib/i18n.ts`, `src/components/spl-provider.tsx`, `src/components/layout/app-shell.tsx` | `src/lib/__tests__/i18n.test.ts` |
| Seed sadar-produk | Data awal mengikuti `PRODUCT_CONFIG` (P1 tanpa posko lapangan, donasi uang, kebutuhan, pemasok, akun CP) | `prisma/seed.ts`, `prisma/seed-plan.ts` | `src/lib/spl/__tests__/seed-plan.test.ts` |

## 2. Kebutuhan Non-Fungsional (NFR)

| ID | Kebutuhan Singkat | Implementasi / Bukti | Status Verifikasi |
| :--- | :--- | :--- | :--- |
| `NFR-01` | Kinerja < 1 detik (p95) | Next.js App Router, Prisma, transaksi basis data | Belum diukur formal pada lingkungan live |
| `NFR-02` | Responsif ≥ 360 px dan ≥ 1280 px | Tailwind CSS pada `src/app/` dan `src/components/` | Inspeksi manual saat pengembangan; verifikasi ulang pada lingkungan live |
| `NFR-03` | Animasi halus | Framer Motion (`src/components/ui/motion-primitives.tsx`) | Inspeksi manual |
| `NFR-04` | Keamanan: hash kata sandi (`bcryptjs`), JWT HS256 cookie `httpOnly`, `AUTH_SECRET` wajib per proyek, HTTPS | `src/lib/auth.ts`, `src/middleware.ts` | Pengujian otomatis penyaringan peran; HTTPS tersedia di URL Vercel. `AUTH_SECRET` harus diatur berbeda di tiap proyek Vercel (lihat README). |
| `NFR-05` | Portal publik tanpa data sensitif | `src/app/api/public/overview/route.ts` | Komentar ID pada berkas; verifikasi manual respons API |
| `NFR-06` | Integritas data: nominal integer & transaksi atomik | `prisma/schema.prisma`, `src/lib/prisma.ts`, transaksi pada route donasi/pengadaan/distribusi | `src/lib/__tests__/domain-helpers.test.ts` |
| `NFR-07` | Kemudahan pemeliharaan: konfigurasi terpusat | `src/lib/spl/validator.ts`, `config/products/*.json` | Tinjauan kode |
| `NFR-08` | Pengujian otomatis Vitest | `src/lib/spl/__tests__/*`, `src/lib/__tests__/*`, `src/app/api/__tests__/*` | Laporan hasil `npm test` (25 pengujian, 7 berkas) |
| `NFR-09` | Satu repositori → ≥ 2 produk live | `config/products/*.json`, `next.config.ts`, `README.md` | **Terverifikasi:** https://poskolog-ringkas.vercel.app/ (P1) dan https://posko-terpadu.vercel.app/ (P2), masing-masing proyek Vercel terpisah dengan database Neon dan `AUTH_SECRET` sendiri |

## 3. Cara Menjalankan Verifikasi

```bash
npm test
```

Perintah tersebut menjalankan seluruh berkas uji Vitest di folder `src/lib/**/__tests__/` dan `src/app/api/__tests__/`.

Verifikasi manual terhadap dua produk live (31 Desember 2026):

- `GET /api/config` → P1 mengembalikan `id: "posko-ringkas"`, P2 mengembalikan `id: "posko-terpadu"`.
- P1: `GET /api/public/overview`, `GET /api/needs`, `GET /api/procurements`, `GET /api/reports/export.csv`, `POST /api/donations` (`jenisDonasi: "UANG"`) → `404 FEATURE_DISABLED`; login `cp@poskolog.id` → `403`.
- P2: endpoint fitur variabel mengembalikan `200`; login `cp@poskolog.id` berhasil.
- P1 hanya menampilkan 1 posko (Posko Utama Pendopo Garut); P2 menampilkan 2 posko.
- ID posko dan ID pengguna pada kedua proyek harus **berbeda** setelah database dipisah.
