# Laporan Audit Teknis & Crosscheck SRS — PoskoLog (Backend & Systems Architecture)

**Tanggal Audit:** 24 Desember 2026  
**Mode Audit:** Read-Only (Berbasis Bukti Codebase & Dokumentasi)  
**Dokumen Acuan:** [SRS.md](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/SRS.md), [api.md](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/api.md), [arsitektur.md](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/arsitektur.md), [planning.md](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/planning.md)

---

## 1. Ringkasan Kondisi Sistem Saat Ini

### 1.1 Stack Aktif (`package.json` & Infrastruktur)
Berdasarkan [package.json](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/package.json), [docker-compose.yml](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docker-compose.yml), [vitest.config.ts](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/vitest.config.ts), dan [next.config.ts](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/next.config.ts):

| Lapisan | Teknologi / Versi | Status Aktual di Codebase |
| :--- | :--- | :--- |
| **Framework & Bahasa** | Next.js `^15.2.3` (App Router), React `^19.0.0`, TypeScript `^5.8.2` | Terpasang dan digunakan di `src/app/` dan `src/components/`. |
| **Styling & UI** | Tailwind CSS `^4.0.14`, `lucide-react` `^0.475.0`, `framer-motion` `^12.4.7`, `recharts` `^2.15.1` | Aktif digunakan di halaman UI. |
| **ORM & Database** | `@prisma/client` `^6.5.0`, `prisma` `^6.5.0`, PostgreSQL `postgres:15-alpine` ([docker-compose.yml](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docker-compose.yml)) | Dependency terpasang di `package.json`, tetapi **direktori `prisma/` belum ada**. |
| **Auth, Validasi & Seed** | `bcryptjs` `^2.4.3`, `jose` `^6.0.8`, `zod` `^3.24.2`, `tsx` `^4.19.3` | Dependency terpasang di `package.json`, tetapi **belum digunakan** karena layer backend belum ada. |
| **Testing** | `vitest` `^3.0.9` ([vitest.config.ts](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/vitest.config.ts)) | Terkonfigurasi dengan alias `@ -> ./src`, tetapi **belum ada satu pun file test**. |
| **Konfigurasi SPL** | 3 file JSON di `config/products/` | Tersedia: [posko-ringkas.json](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/config/products/posko-ringkas.json), [posko-terpadu.json](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/config/products/posko-terpadu.json), [posko-ngo.json](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/config/products/posko-ngo.json), serta [.env.example](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/.env.example). |

### 1.2 Status Frontend
Seluruh layar aplikasi pada [SRS.md §7.1](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/SRS.md) sudah memiliki implementasi antarmuka (Client Components) di `src/app/` dan `src/components/`:
- **Halaman Publik & Auth:** [page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/page.tsx) (Peta Radar 3D/2D + fallback statis), [login/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/login/page.tsx), [portal/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/portal/page.tsx).
- **Halaman Dashboard:** [dashboard/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/page.tsx), [shelters/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/shelters/page.tsx), [refugees/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/refugees/page.tsx), [needs/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/needs/page.tsx), [donations/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/donations/page.tsx), [inventory/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/inventory/page.tsx), [procurements/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/procurements/page.tsx), [distributions/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/distributions/page.tsx), [users/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/users/page.tsx).
- **Komponen Bersama:** [spl-provider.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/spl-provider.tsx), [app-shell.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/layout/app-shell.tsx), [java-radar-map.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/map/java-radar-map.tsx), [motion-primitives.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/ui/motion-primitives.tsx), [signature-pad.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/ui/signature-pad.tsx).

### 1.3 Status Layer Backend & Database
> [!CAUTION]
> **Seluruh layer backend dan database belum ada di repositori saat ini.**

Berdasarkan pemeriksaan direktori aktual:
- `prisma/` **tidak ada** (tidak ada `schema.prisma` maupun `seed.ts`).
- `src/app/api/` **tidak ada** (seluruh 17 grup endpoint `/api/*` yang dipanggil frontend akan mengembalikan HTTP 404).
- `src/lib/` **tidak ada**, padahal diimpor langsung oleh [spl-provider.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/spl-provider.tsx#L4-L6) (`@/lib/spl/types`, `@/lib/auth`, `@/lib/i18n`), [page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/page.tsx#L22) (`@/lib/spl/types`), dan [login/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/login/page.tsx#L8) (`@/lib/spl/types`).
- `src/instrumentation.ts` dan `src/middleware.ts` **tidak ada**.

---

## 2. Ekstraksi Kebutuhan Backend dari `docs/SRS.md`

### 2.1 Entitas Domain (18 Kelas) & Enumerasi (9 Enum)
- **Entitas Inti:** `Bencana`, `Wilayah`, `Posko`, `Pengungsi`, `Petugas`, `Panitia`, `Relawan`, `Donatur`, `Donasi`, `DonasiBarang`, `BarangLogistik`, `Stok`, `Distribusi`.
- **Entitas Fitur Variabel:** `ContactPerson` (`contactPerson`), `DonasiUang` (`cashDonation`), `KebutuhanBantuan` (`needsAssessment`), `Pemasok` (`procurement`), `Pengadaan` (`procurement`).
- **Enumerasi ([SRS.md §3.2](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/SRS.md)):** `RolePetugas`, `StatusPosko`, `KelompokRentan`, `JenisDonatur`, `JenisDonasi`, `KondisiBarang`, `TingkatPrioritas`, `StatusPemenuhan`, `StatusPengiriman`.

### 2.2 Role Pengguna & RBAC ([SRS.md §2.2 & §7.2](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/SRS.md))
- `Petugas` dapat memegang multi-peran (`PANITIA`, `CONTACT_PERSON`, `RELAWAN`) dengan `email`, `passwordHash`, dan flag `aktif`.
- **Panitia:** Akses penuh manajemen bencana/wilayah, posko, akun petugas, master barang, pengadaan & pemasok, ekspor CSV, serta pencatatan donasi/kebutuhan/pengungsi/distribusi.
- **Relawan:** Pengelolaan pengungsi (`/api/refugees`), melihat stok (`/api/items`), mencatat & melihat distribusi (`/api/distributions`), serta melihat ringkasan/bencana/posko.
- **ContactPerson:** Hanya aktif bila fitur `contactPerson: true`. Mengelola kebutuhan (`/api/needs`), donasi (`/api/donations`), dan tampil pada portal publik (`/api/public/overview`).
- **Publik (Tanpa Login):** `/api/config`, `/api/auth/login`, `/api/public/overview`, `/api/public/donate`.

### 2.3 Aturan Bisnis & Variabilitas SPL Inti ([SRS.md §3.3 & §4](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/SRS.md))
1. **Stok Atomik & Unik:** 1 baris `Stok` per `(posko, barangLogistik)`. Penambahan/pengurangan wajib dalam transaksi database atomik (`NFR-06`).
2. **Donasi Barang (`FR-DON-01`):** `LAYAK` otomatis menambah `Stok`; `PERLU_SORTIR` baru menambah `Stok` setelah diverifikasi `PATCH` menjadi `LAYAK` (status `LAYAK` final).
3. **Saldo Donasi Uang & Pengadaan (`FR-PRO-01..02`):** Nominal Rupiah disimpan sebagai integer (`NFR-06`). `Pengadaan.totalBiaya` ≤ saldo `DonasiUang` posko (`INSUFFICIENT_DONATION_BALANCE`), wajib mengacu `KebutuhanBantuan` dengan posko & barang yang cocok (`NEED_REQUIRED`/`NEED_MISMATCH`), dan status `DITERIMA` menambah `Stok` secara final (`INVALID_STATUS_TRANSITION`).
4. **Distribusi (`FR-DST-01`):** `jumlahDisalurkan <= Stok.jumlahTersedia` (`INSUFFICIENT_STOCK`), penerima harus satu posko dengan asal stok (`CROSS_SHELTER_DISTRIBUTION`).
5. **Sinkronisasi Kebutuhan (`§3.3 #5`):** Penambahan stok menaikkan `KebutuhanBantuan.statusPemenuhan` (`TERPENUHI_SEBAGIAN` / `TERPENUHI`) secara satu arah.
6. **Cakupan Posko Tunggal (`FR-POS-02`):** Saat `shelterScale = SINGLE`, seluruh operasi & laporan dibatasi ke posko utama (`409 SHELTER_SCOPE_VIOLATION` untuk posko lain).
7. **Validator SPL & Feature Guard (`FR-CFG-01..02`):** Validasi startup (`C1–C4`, grup OR `recordRecipient`/`digitalSignature`, grup XOR `shelterScale`/`language`), `configGuard()` (`500 INVALID_PRODUCT_CONFIG`), dan `requireFeature()` (`404 FEATURE_DISABLED`).

---

## 3. Matriks Crosscheck (SRS vs Progres Codebase)

| ID/Fitur SRS | Kebutuhan Backend | Status | Bukti di Codebase (Path File) | Gap Teknis |
| :--- | :--- | :--- | :--- | :--- |
| **Domain & DB (18 Entitas)** | Skema Prisma PostgreSQL 15, relasi, enum, unique `(posko, barangLogistik)`, seed data | **Not Started** | [docker-compose.yml](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docker-compose.yml), [package.json](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/package.json) | Direktori `prisma/` (`schema.prisma`, `seed.ts`) belum ada sama sekali. |
| **`FR-CFG-01` & `FR-CFG-02`** | Loader `config/products/*.json`, validator `C1–C4` & OR/XOR, `instrumentation.ts`, `GET /api/config`, `configGuard()`, `requireFeature()` | **Partial** | [config/products/](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/config/products/posko-terpadu.json), [spl-provider.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/spl-provider.tsx), [app-shell.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/layout/app-shell.tsx) | JSON config dan gating UI sudah ada, tetapi `src/lib/spl/*`, `src/instrumentation.ts`, dan `GET /api/config` belum ada (import `@/lib/spl/types` broken). |
| **`FR-CFG-03` (Bahasa ID/EN)** | Dictionary `id`/`en` di `@/lib/i18n` & dukungan `language` dari `/api/config` | **Partial** | [spl-provider.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/spl-provider.tsx#L6), [app-shell.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/layout/app-shell.tsx#L60-L82) | `src/lib/i18n.ts` belum ada; mayoritas teks halaman dashboard di luar sidebar masih hardcoded Bahasa Indonesia. |
| **`FR-USR-01` & `FR-USR-02` (Auth & RBAC)** | `/api/auth/{login,logout,me}`, `/api/users` (`GET,POST,PATCH`), hash `bcryptjs`, JWT cookie `jose`, guard RBAC | **Partial** | [login/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/login/page.tsx), [users/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/users/page.tsx) | UI login & manajemen user ada, tetapi `src/lib/auth.ts`, seluruh route `/api/auth/*`, `/api/users`, dan middleware auth belum ada. |
| **`FR-POS-01..03` (Bencana, Wilayah, Posko)** | `GET/POST/PATCH /api/disasters` & `/api/shelters`, validasi `SINGLE` (`409 SHELTER_SCOPE_VIOLATION`) vs `MULTI` | **Partial** | [shelters/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/shelters/page.tsx) | UI sudah ada dan memanggil `/api/shelters` & `/api/disasters`, tetapi kedua endpoint & `src/lib/spl/scope.ts` belum ada. |
| **`FR-REF-01` & `FR-REF-03` (Pengungsi & Rentan)** | `GET/POST/PATCH /api/refugees` (filter `?q=`, `?kelompokRentan=`, `?rentan=true`), guard `vulnerablePriority` | **Partial** | [refugees/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/refugees/page.tsx) | UI pencarian/filter/CRUD pengungsi sudah ada, tetapi endpoint `/api/refugees` belum ada. |
| **`FR-REF-02` (Kebutuhan Bantuan)** | `GET/POST/PATCH /api/needs`, guard `needsAssessment`, auto-sync status pemenuhan | **Partial** | [needs/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/needs/page.tsx) | UI sudah ada, tetapi `/api/needs` dan `src/lib/needs-sync.ts` belum ada. |
| **`FR-DON-01..03` (Donasi & ContactPerson)** | `GET/POST/PATCH /api/donations`, transaksi atomik stok, verifikasi `PERLU_SORTIR → LAYAK`, `DonasiUang` & guard `contactPerson` | **Partial** | [donations/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/donations/page.tsx), [users/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/users/page.tsx) | UI sudah ada, tetapi `/api/donations` dan enforcement `contactPerson` di backend belum ada. |
| **`FR-LOG-01` & `FR-LOG-02` (Stok & Kedaluwarsa)** | `GET/POST /api/items`, kalkulasi status `AMAN`/`MENDEKATI`/`KEDALUWARSA` (≤ 14 hari), guard `expiryTracking` | **Partial** | [inventory/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/inventory/page.tsx) | UI stok & filter kedaluwarsa sudah ada, tetapi `/api/items` belum ada. |
| **`FR-PRO-01` & `FR-PRO-02` (Pengadaan & Pemasok)** | `GET/POST/PATCH /api/procurements` (`SUPPLIER` & `Pengadaan`), validasi saldo `DonasiUang`, validasi `KebutuhanBantuan`, `DITERIMA` final + tambah stok | **Partial** | [procurements/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/procurements/page.tsx) | UI pengadaan & tambah pemasok sudah ada, tetapi `/api/procurements` belum ada. |
| **`FR-DST-01` & `FR-DST-02` (Distribusi & TTD Digital)** | `GET/POST /api/distributions`, validasi stok & satu posko, pengurangan stok atomik, validasi data URL TTD digital | **Partial** | [distributions/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/distributions/page.tsx), [signature-pad.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/ui/signature-pad.tsx) | UI & kanvas TTD sudah ada, tetapi `/api/distributions` belum ada. |
| **`FR-REP-01` & `FR-REP-02` (Ringkasan & Ekspor CSV)** | `GET /api/reports/summary` (KPI, chart, 5 distribusi terkini) & `GET /api/reports/export.csv` (`from`/`to`, guard `csvExport`, Panitia only) | **Partial** | [dashboard/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/page.tsx), [users/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/users/page.tsx#L169-L176) | UI dashboard & link unduh CSV sudah ada, tetapi kedua endpoint `/api/reports/*` belum ada. |
| **`FR-PUB-01` & `NFR-05` (Portal Publik)** | `GET /api/public/overview` (tanpa PII pengungsi/donatur) & `POST /api/public/donate` (`PERLU_SORTIR`), guard `publicPortal` | **Mocked** | [page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/page.tsx#L56-L234), [portal/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/portal/page.tsx) | Halaman `/` menggunakan data statis fallback (`DISASTER_NODES`, `FALLBACK_NEEDS`, `stats`); `/api/public/*` belum ada. |
| **`NFR-08` (Automated Testing)** | Pengujian otomatis Vitest untuk validator SPL (`FR-CFG-01`) dan aturan bisnis utama | **Not Started** | [vitest.config.ts](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/vitest.config.ts) | Belum ada file test (`*.test.ts`) di repositori. |

---

## 4. Temuan Kritis & Pertanyaan Terbuka

### 4.1 Temuan Kritis & Kontradiksi
1. **Ketidaksesuaian Status Dokumen vs Codebase Aktual:**  
   [planning.md](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/planning.md) menyatakan seluruh Iterasi 1–4 telah "Selesai di Phase 3/4/5", dan [arsitektur.md](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/arsitektur.md) merujuk ke `src/lib/spl/`, `src/lib/needs-sync.ts`, dan `src/instrumentation.ts`. Faktanya, **seluruh direktori `prisma/`, `src/lib/`, `src/app/api/`, serta file test tidak ada di repositori**, sehingga proyek saat ini hanya berisi lapisan frontend (yang mengalami broken import `@/lib/*`).
2. **Kontradiksi Akun Demo Terpadu vs Aturan `C4` & `FR-DON-03`:**  
   [login/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/login/page.tsx#L73-L90) dan [README.md](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/README.md#L27-L31) mengasumsikan satu akun demo `petugas@poskolog.id` yang memegang semua peran (`PANITIA`, `CONTACT_PERSON`, `RELAWAN`). Namun pada varian `posko-ringkas` dan `posko-ngo`, fitur `contactPerson` bernilai `false` dan batasan **C4** melarang `ContactPerson` pada `Posko Tunggal`. Seed dan mekanisme login/sesi harus menangani hal ini agar tidak melanggar `FR-CFG-02`/`C4`.
3. **Cakupan `i18n` (`FR-CFG-03`) Baru Parsial di UI:**  
   [app-shell.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/layout/app-shell.tsx) membaca `dict` dari `useSpl()`, namun hampir semua halaman konten (`dashboard/*`, `portal`, `login`, `page.tsx`) masih memakai teks Bahasa Indonesia secara langsung. Jika `posko-ngo` (`language: "en"`) dijalankan, antarmuka hanya akan berbahasa Inggris di sidebar.
4. **Kontrak Response JSON Frontend Sudah Terkunci:**  
   Halaman UI mengharapkan struktur payload spesifik (mis. `{ summary }` dari `/api/reports/summary`, `{ procurements, suppliers, availableBalance }` dari `/api/procurements`, `{ catalog, stocks }` dari `/api/items`, `{ disasters, shelters, urgentNeeds, catalog, contactPersons, transparency, features }` dari `/api/public/overview`). Implementasi API wajib mengikuti kontrak UI + [api.md](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/api.md) secara presisi.
5. **Fallback Statis pada Halaman Utama (`/`):**  
   [page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/page.tsx#L56-L234) memiliki `DISASTER_NODES` dan `stats` statis yang tampil ketika `/api/public/overview` gagal/404, termasuk saat `publicPortal: false` jika guard UI tidak menyembunyikan seluruh section publik sebelum config termuat.

### 4.2 Pertanyaan Terbuka Sebelum Masuk Tahap Planning
1. **Strategi Seed untuk Varian `contactPerson: false`:** Untuk akun demo `petugas@poskolog.id`, apakah seed perlu menyesuaikan role berdasarkan `PRODUCT_CONFIG` (hanya `PANITIA` + `RELAWAN` jika `contactPerson: false`), atau apakah `getActiveSession`/login memfilter role `CONTACT_PERSON` secara dinamis saat fitur nonaktif?
2. **Cakupan Implementasi Backend Saat Ini:** Apakah kita memprioritaskan implementasi penuh seluruh backend (`prisma/`, `src/lib/`, `src/instrumentation.ts`, seluruh 17 grup endpoint `/api/*`, dan test Vitest) agar sesuai dengan UI dan SRS, atau bertahap per iterasi (P1 dahulu lalu P2)?
3. **Kesiapan Database Lokal:** Apakah PostgreSQL (via `docker-compose.yml` atau instance lokal/Neon) tersedia untuk menjalankan `prisma db push`, `db:seed`, dan pengujian integrasi?
4. **Penanganan `i18n` (`FR-CFG-03`):** Apakah cakupan backend cukup menyediakan `src/lib/i18n.ts` sesuai ekspektasi `spl-provider.tsx` dan `app-shell.tsx`, atau halaman dashboard lain juga perlu di-refactor agar mendukung Bahasa Inggris untuk varian `posko-ngo`?
