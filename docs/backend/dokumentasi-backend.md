# Dokumentasi Pengembangan Backend & Penggunaan AI — PoskoLog

Dokumen ini merangkum arsitektur dan implementasi backend **PoskoLog** yang telah dikerjakan berdasarkan kebutuhan pada [SRS.md](../../docs/SRS.md), [api.md](../../docs/api.md), dan [arsitektur.md](../../docs/arsitektur.md), serta mencatat penggunaan AI (model, *tools*, dan *workflow/skill*) selama proses pengembangan.

Dokumen terkait di folder ini:
- [penggunaan-ai-backend.md](penggunaan-ai-backend.md) — Dokumentasi penggunaan AI (model, *tools*, *workflow*, dan lampiran percakapan, termasuk ringkasan audit awal serta rencana implementasi 6 fase).
- [`docs/keterlacakan.md`](../keterlacakan.md) — Pemetaan ID kebutuhan ke berkas implementasi dan pengujian.
- [`docs/qa-checklist.md`](../qa-checklist.md) — Daftar periksa pengujian manual (QA).

---

## 1. Ringkasan Implementasi Backend Berdasarkan Kebutuhan SRS

### 1.1 Skema Database & Seed (`prisma/`)
- **[schema.prisma](../../prisma/schema.prisma)**: Memodelkan **18 kelas domain** (`Bencana`, `Wilayah`, `Posko`, `Pengungsi`, `Petugas`, `Panitia`, `ContactPerson`, `Relawan`, `Donatur`, `Donasi`, `DonasiBarang`, `DonasiUang`, `BarangLogistik`, `Stok`, `KebutuhanBantuan`, `Pemasok`, `Pengadaan`, `Distribusi`, beserta tabel penghubung `BencanaWilayah`) dan **9 enumerasi** (`RolePetugas`, `StatusPosko`, `KelompokRentan`, `JenisDonatur`, `JenisDonasi`, `KondisiBarang`, `TingkatPrioritas`, `StatusPemenuhan`, `StatusPengiriman`).
  - Menjamin keunikan stok per posko dan barang lewat `@@unique([poskoId, barangLogistikId])` pada model `Stok`.
  - Menyimpan nominal Rupiah (`DonasiUang.nominalUang`, `Pengadaan.totalBiaya`) dalam tipe `Int` (`NFR-06`).
- **[seed.ts](../../prisma/seed.ts)**: Mengisi data awal sesuai `PRODUCT_CONFIG` melalui rencana `buildSeedPlan()` ([seed-plan.ts](../../prisma/seed-plan.ts)). Untuk varian lengkap (`posko-terpadu`): bencana, wilayah, 2 posko, katalog barang, stok, pengungsi, donasi awal (barang + uang), kebutuhan bantuan, pemasok, riwayat distribusi, serta tiga akun demo per peran (`panitia@poskolog.id`, `cp@poskolog.id`, `relawan@poskolog.id`) dengan kata sandi `password123`. Untuk varian ringkas (`posko-ringkas`): hanya 1 posko, 2 akun (`panitia`, `relawan`), tanpa donasi uang, kebutuhan bantuan, pemasok, maupun tanggal kedaluwarsa.

### 1.2 Mekanisme Software Product Line (SPL) (`src/lib/spl/` & `src/instrumentation.ts`)
- **[types.ts](../../src/lib/spl/types.ts)**: Definisi tipe `ProductConfig`, `ProductFeatures`, `BooleanFeatureKey`, `ShelterScale`, dan `Language`.
- **[validator.ts](../../src/lib/spl/validator.ts)**: Membaca konfigurasi dari `config/products/<PRODUCT_CONFIG>.json` dan memvalidasi aturan grup OR (`recordRecipient || digitalSignature`), grup XOR (`shelterScale`, `language`), serta 4 batasan lintas-pohon `C1–C4` (`FR-CFG-01`).
- **[instrumentation.ts](../../src/instrumentation.ts)**: Menjalankan validasi konfigurasi SPL saat startup server Next.js (menggunakan *dynamic import* pada runtime `nodejs` agar tidak terbawa ke Edge bundle).
- **[guards.ts](../../src/lib/spl/guards.ts)**: Menyediakan `configGuard()` (`500 INVALID_PRODUCT_CONFIG`) dan `requireFeature()` (`404 FEATURE_DISABLED`) untuk menegakkan `FR-CFG-02` di setiap endpoint.
- **[scope.ts](../../src/lib/spl/scope.ts)**: Menyediakan `resolvePoskoScope()` dan `validatePoskoScope()` untuk membatasi operasi ke posko utama saat `shelterScale = SINGLE` (`409 SHELTER_SCOPE_VIOLATION`, `FR-POS-02`).

### 1.3 Autentikasi, RBAC, Middleware & i18n
- **[auth.ts](../../src/lib/auth.ts)**: Hash kata sandi (`bcryptjs`), pembuatan dan verifikasi JWT sesi (`jose`, cookie `HttpOnly` `poskolog_session`), `filterEffectiveRoles()` (menyaring `CONTACT_PERSON` jika fitur `contactPerson` nonaktif), serta `requireAuth(allowedRoles)` untuk RBAC (`FR-USR-01..02`, `NFR-04`).
- **[middleware.ts](../../src/middleware.ts)**: Proteksi server-side untuk seluruh rute `/dashboard/:path*` dengan verifikasi token JWT.
- **[i18n.ts](../../src/lib/i18n.ts)**: Menyediakan `getDictionary("id" | "en")` untuk navigasi dan label umum (`FR-CFG-03`).
- **[api-response.ts](../../src/lib/api-response.ts)**: Format respons error standar `{ error, message }` dan penanganan error validasi Zod (`400 VALIDATION_ERROR`).

### 1.4 Helper Aturan Bisnis & Endpoint REST API (`src/app/api/`)
- **[needs-sync.ts](../../src/lib/needs-sync.ts)**: `syncNeedStatusForStock()` menaikkan `KebutuhanBantuan.statusPemenuhan` secara satu arah (`BELUM_TERPENUHI` → `TERPENUHI_SEBAGIAN` → `TERPENUHI`) di dalam transaksi saat stok bertambah (`SRS §3.3 #5`).
- **[domain-helpers.ts](../../src/lib/domain-helpers.ts)**: `computeExpiryStatus()` (`AMAN` / `MENDEKATI` ≤ 14 hari / `KEDALUWARSA` untuk `FR-LOG-02`) dan `getAvailableCashBalance()` untuk perhitungan saldo dana posko (`FR-PRO-01`).

Daftar **17 grup endpoint REST API** yang telah diimplementasikan:

| Kategori | Endpoint | Metode | Kebutuhan SRS |
| :--- | :--- | :--- | :--- |
| **Konfigurasi & Auth** | `/api/config` | `GET` | `FR-CFG-01..03` |
| | `/api/auth/login`, `/api/auth/logout`, `/api/auth/me` | `POST`, `GET` | `FR-USR-02`, `NFR-04` |
| | `/api/users` | `GET`, `POST`, `PATCH` | `FR-USR-01`, `FR-DON-03` |
| **Operasional Inti** | `/api/disasters` | `GET`, `POST`, `PATCH` | `FR-POS-01` |
| | `/api/shelters` | `GET`, `POST`, `PATCH` | `FR-POS-02..03` |
| | `/api/refugees` | `GET`, `POST`, `PATCH` | `FR-REF-01`, `FR-REF-03` |
| | `/api/items` | `GET`, `POST` | `FR-LOG-01..02` |
| | `/api/donations` | `GET`, `POST`, `PATCH` | `FR-DON-01..02`, `NFR-06` |
| | `/api/distributions` | `GET`, `POST` | `FR-DST-01..02`, `NFR-06` |
| **Fitur Variabel & Laporan** | `/api/needs` | `GET`, `POST`, `PATCH` | `FR-REF-02` |
| | `/api/procurements` | `GET`, `POST`, `PATCH` | `FR-PRO-01..02` |
| | `/api/reports/summary` | `GET` | `FR-REP-01` |
| | `/api/reports/export.csv` | `GET` | `FR-REP-02` |
| **Portal Publik** | `/api/public/overview` | `GET` | `FR-PUB-01`, `NFR-05` |
| | `/api/public/donate` | `POST` | `FR-PUB-01` |

- **Guard fitur per varian (pembaruan 31 Desember 2026):**
  - `GET /api/donations` menyaring donasi `UANG` saat `cashDonation=false`; `PATCH /api/donations` menolak verifikasi donasi `UANG` dengan `404 FEATURE_DISABLED`.
  - `GET /api/disasters` memakai `resolvePoskoScope()` sehingga relasi `posko` hanya memuat posko utama pada mode `SINGLE`.
  - `GET /api/users` menyaring peran `CONTACT_PERSON` dan menyembunyikan akun yang hanya memegang peran tersebut saat `contactPerson=false`.
  - Beranda (`src/app/page.tsx`) tidak lagi memakai `DISASTER_NODES`/`FALLBACK_NEEDS` statis; data hanya dari `GET /api/public/overview`.
  - Seed membaca `PRODUCT_CONFIG` (`prisma/seed-plan.ts`) agar data awal konsisten dengan varian.

### 1.5 Perbaikan Kontrak Integrasi UI
- **Validasi `POST /api/disasters` ([route.ts](../../src/app/api/disasters/route.ts))**: Halaman `/dashboard/shelters` mengirim data wilayah dalam objek bersarang `wilayah: { namaWilayah, kecamatan, kabupatenKota, provinsi, kondisiAksesJalan }`. Skema Zod pada `POST /api/disasters` telah diperbarui untuk menerima format bersarang maupun format *flat*, sehingga error `400 Bad Request` pada form Bencana & Wilayah terselesaikan.

### 1.6 Pengujian Otomatis & Verifikasi
- **[validator.test.ts](../../src/lib/spl/__tests__/validator.test.ts)** (6 pengujian): Validasi 3 konfigurasi resmi (`posko-ringkas`, `posko-terpadu`, `posko-ngo`) serta penolakan pelanggaran `C1`, `C2`, `C3`, `C4`, dan grup OR (`FR-CFG-01`).
- **[business-rules.test.ts](../../src/lib/__tests__/business-rules.test.ts)** (6 pengujian): Feature guard `404 FEATURE_DISABLED` (`FR-CFG-02`), `configGuard` `500 INVALID_PRODUCT_CONFIG` (`FR-CFG-01`), penyaringan peran `CONTACT_PERSON` (`FR-DON-03`), status kedaluwarsa (`FR-LOG-02`), dan sinkronisasi status kebutuhan bantuan (`FR-REF-02`, `SRS §3.3 #5`).
- **[scope.test.ts](../../src/lib/spl/__tests__/scope.test.ts)** (2 pengujian): Pembatasan cakupan posko tunggal (`FR-POS-02`, `409 SHELTER_SCOPE_VIOLATION`) dan akses multi-posko (`FR-POS-03`).
- **[i18n.test.ts](../../src/lib/__tests__/i18n.test.ts)** (1 pengujian): Ketersediaan kamus bahasa Indonesia/Inggris (`FR-CFG-03`).
- **[domain-helpers.test.ts](../../src/lib/__tests__/domain-helpers.test.ts)** (2 pengujian): Perhitungan saldo donasi uang hanya dari donasi berstatus `TERVERIFIKASI` dan pengurangan total pengadaan (`FR-DON-02`, `FR-PRO-01`, `NFR-06`).
- **[seed-plan.test.ts](../../src/lib/spl/__tests__/seed-plan.test.ts)** (3 pengujian): Rencana seed sadar-produk untuk `posko-ringkas`, `posko-terpadu`, dan `posko-ngo`.
- **[spl-guards.test.ts](../../src/app/api/__tests__/spl-guards.test.ts)** (5 pengujian): Guard donasi uang pada `GET`/`PATCH /api/donations` untuk `posko-ringkas`, izin verifikasi pada `posko-terpadu`, cakupan posko tunggal pada `GET /api/disasters`, dan filter peran `CONTACT_PERSON` pada `GET /api/users`.
- **Hasil Verifikasi**:
  - `npm run build` (`prisma generate && next build`): **Lulus (exit code `0`)** pada verifikasi pengembangan backend dan verifikasi 31 Desember 2026.
  - `npm test` (`vitest run`): **Lulus (7 berkas test, 25 pengujian lulus)**.
  - `npx tsc --noEmit`: **Lulus (exit code `0`)**.
- **Catatan status:** pengujian alur API end-to-end otomatis terhadap lingkungan *live* dan pengukuran kinerja formal belum dilakukan; verifikasi manual dua produk live (31 Desember 2026) tercatat pada [`docs/keterlacakan.md`](../keterlacakan.md) dan [`docs/qa-checklist.md`](../qa-checklist.md).
