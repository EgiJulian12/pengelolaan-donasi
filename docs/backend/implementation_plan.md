# Rencana Implementasi Backend — PoskoLog (SPL)

**Mode:** Planning Only (Belum ada perubahan kode atau database)  
**Basis Acuan:** [SRS.md](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/SRS.md), [api.md](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/api.md), [arsitektur.md](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/arsitektur.md), [audit_backend_srs.md](file:///C:/Users/DELL%203420/.gemini/antigravity/brain/718e7a6f-0110-4a01-9436-1790deeb14ef/audit_backend_srs.md)

Rencana ini membagi pembangunan backend menjadi **6 fase berurutan** berdasarkan dependensi teknis, dengan *checkpoint* persetujuan manusia di setiap titik berisiko (perubahan skema DB, kontrak API, dan penyesuaian UI/mock).

---

## Fase 1 — Pondasi SPL, Konfigurasi Produk & Skema Database

### 1. Tujuan & Cakupan SRS
- Membangun fondasi *Software Product Line* (SPL) untuk pembacaan & validasi konfigurasi produk saat startup (`FR-CFG-01`, `FR-CFG-02`, `NFR-07`).
- Membangun skema relasional PostgreSQL 15 melalui Prisma ORM yang memodelkan seluruh **18 entitas domain** dan **9 enumerasi** (`NFR-06`, [SRS.md §3](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/SRS.md)).
- Menyediakan *seed* data awal agar lingkungan lokal/cloud langsung dapat diuji untuk ketiga konfigurasi produk.

### 2. Daftar Deliverable & File Target
- `src/lib/spl/types.ts` — Definisi tipe `ProductConfig`, `ProductFeatures`, `ShelterScale` (`SINGLE | MULTI`), `Language` (`id | en`).
- `src/lib/spl/validator.ts` — Loader `config/products/<PRODUCT_CONFIG>.json` dan validator aturan grup OR (`recordRecipient || digitalSignature`), XOR (`shelterScale`, `language`), serta 4 batasan lintas-pohon `C1–C4`.
- `src/lib/spl/guards.ts` — Helper `configGuard()` (`500 INVALID_PRODUCT_CONFIG`) dan `requireFeature()` (`404 FEATURE_DISABLED`) sesuai [arsitektur.md §3](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/arsitektur.md).
- `src/lib/spl/scope.ts` — Helper `resolvePoskoScope()` dan `validatePoskoScope()` untuk mode `SINGLE` (`409 SHELTER_SCOPE_VIOLATION`, `FR-POS-02`).
- `src/instrumentation.ts` — Hook startup Next.js untuk menjalankan `validateProductConfig()` (`FR-CFG-01`).
- `src/lib/prisma.ts` — Singleton PrismaClient.
- `prisma/schema.prisma` — 18 entitas (`Bencana`, `Wilayah`, `BencanaWilayah` [assumption], `Posko`, `Pengungsi`, `Petugas`, `Panitia`, `ContactPerson`, `Relawan`, `Donatur`, `Donasi`, `DonasiBarang`, `DonasiUang`, `BarangLogistik`, `Stok`, `KebutuhanBantuan`, `Pemasok`, `Pengadaan`, `Distribusi`) + 9 enum.
- `prisma/seed.ts` — Seed data bencana, wilayah, posko, katalog barang, donasi, kebutuhan, dan akun petugas demo (`petugas@poskolog.id`).

### 3. Prasyarat & Dependensi
- PostgreSQL 15 aktif (melalui [docker-compose.yml](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docker-compose.yml) atau *managed PostgreSQL*) dan file `.env` disalin dari [.env.example](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/.env.example).
- Tidak memerlukan penambahan dependency baru di [package.json](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/package.json) (`@prisma/client`, `prisma`, `zod`, `tsx` sudah terpasang).

### 4. Kriteria Selesai & Verifikasi (Binary Pass/Fail)
- `npm run db:generate` keluar dengan kode `0`.
- `npm run db:push` keluar dengan kode `0` dan seluruh tabel/enum terbentuk di PostgreSQL.
- `npm run db:seed` keluar dengan kode `0` secara idempoten (aman dijalankan ulang).
- Uji startup dengan konfigurasi tidak valid (mis. `procurement: true` tanpa `cashDonation`) gagal dengan pesan pelanggaran `C1`.

### 5. Risiko & Keputusan yang Memerlukan Konfirmasi User
- **[CHECKPOINT APPROVAL — Schema DB]:** Persetujuan rancangan `prisma/schema.prisma` sebelum menjalankan `db:push`, khususnya:
  - `[assumption]` Pemodelan pewarisan `Petugas` (`Panitia`, `ContactPerson`, `Relawan`) menggunakan tabel profil 1:1 opsional ke `Petugas` atau kolom spesialisasi langsung di `Petugas` (UI `/api/users` mengirim `saluranKomunikasi`, `jamSiaga`, `areaLayananDonatur` langsung di payload flat).
  - `[assumption]` Strategi relasi `DonasiUang` ↔ `Pengadaan`: menggunakan agregasi saldo per `Posko` (`SUM(DonasiUang.nominalUang) - SUM(Pengadaan.totalBiaya)`) atau tabel alokasi eksplisit.
  - `[assumption]` Penanganan akun demo `petugas@poskolog.id` pada seed saat `PRODUCT_CONFIG="posko-ringkas"` / `"posko-ngo"` (hanya diberi role `PANITIA` + `RELAWAN` jika `contactPerson: false`, atau difilter saat runtime).

---

## Fase 2 — Autentikasi, Sesi, RBAC, Config API & i18n Core

### 1. Tujuan & Cakupan SRS
- Menyediakan autentikasi sesi terenkripsi JWT (`jose`) + hash kata sandi `bcryptjs` (`NFR-04`, `FR-USR-01..02`).
- Menyediakan endpoint konfigurasi SPL (`GET /api/config`), autentikasi (`/api/auth/*`), dan manajemen pengguna (`/api/users`).
- Menyediakan kamus bahasa (`@/lib/i18n`) yang diimpor oleh [spl-provider.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/spl-provider.tsx#L6) (`FR-CFG-03`).

### 2. Daftar Deliverable & File Target
- `src/lib/auth.ts` — `hashPassword`, `verifyPassword`, `signSession`, `verifySession`, `getActiveSession()` (memfilter/menegakkan fitur `contactPerson` sesuai [arsitektur.md §3](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/arsitektur.md)), serta helper `requireAuth(allowedRoles)`.
- `src/lib/api-response.ts` — Helper format error standar `{ error, message }` dengan status `400/401/403/404/409/500/503` ([api.md](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/api.md)).
- `src/lib/i18n.ts` — Mengekspor `getDictionary(lang)` berisi key `common.*` dan `nav.*` sesuai pemakaian di [spl-provider.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/spl-provider.tsx) dan [app-shell.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/layout/app-shell.tsx).
- `src/middleware.ts` `[assumption]` — Proteksi server-side untuk rute `/dashboard/*` agar tidak hanya bergantung pada redirect client-side di `AppShell`.
- `src/app/api/config/route.ts` (`GET /api/config`)
- `src/app/api/auth/login/route.ts` (`POST /api/auth/login`)
- `src/app/api/auth/logout/route.ts` (`POST /api/auth/logout`)
- `src/app/api/auth/me/route.ts` (`GET /api/auth/me`)
- `src/app/api/users/route.ts` (`GET, POST, PATCH /api/users` — khusus `PANITIA`, menolak `CONTACT_PERSON` dengan `400 FEATURE_DISABLED` saat `contactPerson: false`).

### 3. Prasyarat & Dependensi
- Fase 1 selesai (`prisma/schema.prisma`, `src/lib/spl/*`, `src/lib/prisma.ts`, dan data seed `Petugas` tersedia).

### 4. Kriteria Selesai & Verifikasi (Binary Pass/Fail)
- `GET /api/config` mengembalikan HTTP `200` dengan struktur `ProductConfig` aktif.
- `POST /api/auth/login` dengan `petugas@poskolog.id` mengembalikan HTTP `200` + cookie `HttpOnly`, lalu `GET /api/auth/me` mengembalikan `{ user: { userId, namaLengkap, roles, ... } }`.
- `GET /api/users` tanpa sesi mengembalikan `401 UNAUTHORIZED`; dengan peran `RELAWAN` mengembalikan `403 FORBIDDEN`; dengan peran `PANITIA` mengembalikan `200 { users }`.
- Login di [login/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/login/page.tsx) berhasil masuk ke `/dashboard` dan sidebar di [app-shell.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/layout/app-shell.tsx) ter-render tanpa error `getDictionary`.

### 5. Risiko & Keputusan yang Memerlukan Konfirmasi User
- **[CHECKPOINT APPROVAL — Kontrak Sesi & Middleware]:**
  - `[assumption]` Nama field `SessionPayload` yang diharapkan UI adalah `{ userId, email, namaLengkap, roles, poskoId? }` (merujuk pemakaian `user.userId`, `user.namaLengkap`, `user.roles` di [users/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/users/page.tsx#L345) dan [app-shell.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/components/layout/app-shell.tsx#L140)).
  - Konfirmasi apakah `src/middleware.ts` diperlukan untuk memblokir `/dashboard/*` di level server (SSR/Edge) sebelum HTML dikirim ke klien.

---

## Fase 3 — Core Domain APIs (Operasional Inti Posko)

### 1. Tujuan & Cakupan SRS
Mengimplementasikan seluruh alur operasional **Inti** (wajib ada di P1 `posko-ringkas`, P2 `posko-terpadu`, maupun P3 `posko-ngo`):
- Bencana, Wilayah & Posko (`FR-POS-01`, `FR-POS-02`, `FR-POS-03`).
- Pengungsi (`FR-REF-01`).
- Katalog `BarangLogistik` & `Stok` dasar (`FR-LOG-01`).
- Penerimaan `DonasiBarang` + verifikasi `PERLU_SORTIR → LAYAK` (`FR-DON-01`).
- `Distribusi` bantuan dasar dengan pengurangan stok atomik (`FR-DST-01`, `NFR-06`).

### 2. Daftar Deliverable & File Target
- `src/app/api/disasters/route.ts` (`GET, POST, PATCH /api/disasters` — kelola `Bencana` & `Wilayah` terdampak).
- `src/app/api/shelters/route.ts` (`GET, POST, PATCH /api/shelters` — terintegrasi `resolvePoskoScope`/`validatePoskoScope`; menolak pembuatan posko ke-2 atau akses posko lain saat `shelterScale = SINGLE` dengan `409 SHELTER_SCOPE_VIOLATION`).
- `src/app/api/refugees/route.ts` (`GET, POST, PATCH /api/refugees` — mendukung filter `?q=` nama/NIK, `?kelompokRentan=`, `?rentan=true`).
- `src/app/api/items/route.ts` (`GET, POST /api/items` — mengembalikan `{ stocks, catalog }`).
- `src/app/api/donations/route.ts` (`GET, POST, PATCH /api/donations` — implementasi awal untuk `DonasiBarang`: upsert `Donatur`, transaksi atomik penambahan `Stok` jika `LAYAK`, verifikasi `PATCH` `PERLU_SORTIR → LAYAK` bersifat final).
- `src/app/api/distributions/route.ts` (`GET, POST /api/distributions` — transaksi atomik validasi `jumlahDisalurkan <= Stok.jumlahTersedia` (`409 INSUFFICIENT_STOCK`), validasi satu posko (`409 CROSS_SHELTER_DISTRIBUTION`), dan pengurangan stok).

### 3. Prasyarat & Dependensi
- Fase 1 & Fase 2 selesai (Skema Prisma, `scope.ts`, `auth.ts`, `api-response.ts`, dan `/api/auth/*` berfungsi).

### 4. Kriteria Selesai & Verifikasi (Binary Pass/Fail)
- Seluruh halaman inti (`/dashboard/shelters`, `/dashboard/refugees`, `/dashboard/inventory`, `/dashboard/donations`, `/dashboard/distributions`) berhasil melakukan operasi baca/tambah/ubah melalui UI tanpa HTTP 4xx/5xx tak terduga.
- Skenario Gherkin `FR-DON-01` (DonasiBarang `LAYAK` 15 unit ke stok 10 → stok menjadi 25) lulus.
- Skenario Gherkin `FR-DST-01` (Distribusi 6 unit saat stok 4 → ditolak `409 INSUFFICIENT_STOCK`, stok tetap 4) lulus.
- Pada `PRODUCT_CONFIG="posko-ringkas"` (`SINGLE`), `POST /api/shelters` ditolak `409 SHELTER_SCOPE_VIOLATION`.

### 5. Risiko & Keputusan yang Memerlukan Konfirmasi User
- **[CHECKPOINT APPROVAL — Kontrak Payload]:**
  - `[assumption]` Pada `POST /api/shelters` / `GET /api/disasters`, struktur nested relasi `wilayah` harus cocok dengan [shelters/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/shelters/page.tsx#L14-L32) (`disasters[].wilayah[].wilayah` dan `shelters[]._count`).
  - `[assumption]` Penentuan "posko utama" pada mode `Posko Tunggal`: menggunakan posko pertama berdasarkan `tanggalDidirikan ASC` / `createdAt ASC` sesuai [SRS.md §3.3 #6](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/SRS.md).

---

## Fase 4 — Fitur Variabel Lanjutan, Pelaporan & Portal Publik

### 1. Tujuan & Cakupan SRS
Melengkapi seluruh fitur opsional/variabel SPL beserta *feature guard* (`FR-CFG-02`) dan aturan bisnis lanjutannya:
- `Identifikasi Kebutuhan` (`FR-REF-02`) & sinkronisasi otomatis status pemenuhan ([SRS.md §3.3 #5](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/SRS.md)).
- `Prioritas Kelompok Rentan` (`FR-REF-03`) & `Pemantauan Kedaluwarsa` (`FR-LOG-02`).
- `Donasi Uang` (`FR-DON-02`), `Narahubung / ContactPerson` (`FR-DON-03`), `Pengadaan ke Pemasok` (`FR-PRO-01..02`).
- `Tanda Tangan / Paraf Digital` (`FR-DST-02`).
- `Pelaporan Ringkasan` (`FR-REP-01`), `Ekspor CSV` (`FR-REP-02`), dan `Portal Transparansi Publik` (`FR-PUB-01`, `NFR-05`).

### 2. Daftar Deliverable & File Target
- `src/lib/needs-sync.ts` — Helper `syncNeedStatusForStock()` dipanggil dalam transaksi `DonasiBarang` (`LAYAK`/verifikasi) dan `Pengadaan` (`DITERIMA`) untuk menaikkan `statusPemenuhan` satu arah.
- `src/app/api/needs/route.ts` (`GET, POST, PATCH /api/needs` — guard `requireFeature("needsAssessment")`).
- `src/app/api/procurements/route.ts` (`GET, POST, PATCH /api/procurements` — guard `requireFeature("procurement")`, `SUPPLIER` & `Pengadaan`, validasi `kebutuhanBantuanId`, validasi saldo `DonasiUang`, `DITERIMA` final + tambah `Stok` + `syncNeedStatusForStock`).
- Pembaruan pada endpoint Fase 3:
  - `src/app/api/donations/route.ts` — tambah dukungan `DonasiUang` (`cashDonation`), wajib `tanggalKedaluwarsa` bila `expiryTracking` aktif & `apakahMudahKedaluwarsa: true`, panggil `syncNeedStatusForStock`.
  - `src/app/api/items/route.ts` — kalkulasi `expiryStatus` (`AMAN`, `MENDEKATI` ≤ 14 hari, `KEDALUWARSA`) & simpan `apakahMudahKedaluwarsa` hanya jika `expiryTracking` aktif.
  - `src/app/api/refugees/route.ts` — simpan `kelompokRentan` hanya jika `vulnerablePriority` aktif.
  - `src/app/api/distributions/route.ts` — validasi format `data:image/...` dan simpan `tandaTanganAtauParafPenerima` hanya jika `digitalSignature` aktif.
- `src/app/api/reports/summary/route.ts` (`GET /api/reports/summary` — kembalikan `{ summary }` sesuai struktur [dashboard/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/page.tsx#L19-L41)).
- `src/app/api/reports/export.csv/route.ts` (`GET /api/reports/export.csv` — guard `requireFeature("csvExport")`, khusus `PANITIA`, filter `from`/`to`, `Content-Type: text/csv`).
- `src/app/api/public/overview/route.ts` (`GET /api/public/overview` — guard `requireFeature("publicPortal")`, tanpa PII pengungsi/donatur `NFR-05`, sertakan `contactPersons` hanya jika `contactPerson` aktif, return `503` jika DB gagal).
- `src/app/api/public/donate/route.ts` (`POST /api/public/donate` — guard `requireFeature("publicPortal")` & `cashDonation` untuk uang, simpan `DonasiBarang` sebagai `PERLU_SORTIR`, kembalikan `{ receiptNo }`).

### 3. Prasyarat & Dependensi
- Fase 3 selesai dan terverifikasi.

### 4. Kriteria Selesai & Verifikasi (Binary Pass/Fail)
- Skenario Gherkin `FR-PRO-01` (Pengadaan > saldo DonasiUang → ditolak `409 INSUFFICIENT_DONATION_BALANCE`) lulus.
- `PATCH /api/procurements` menjadi `DITERIMA` menambah `Stok` dan menaikkan `KebutuhanBantuan.statusPemenuhan`; percobaan mengubah kembali dari `DITERIMA` ditolak `409 INVALID_STATUS_TRANSITION`.
- Endpoint fitur nonaktif pada `posko-ringkas` (`/api/needs`, `/api/procurements`, `/api/reports/export.csv`, `/api/public/overview`) mengembalikan `404 FEATURE_DISABLED`.
- `GET /api/public/overview` tidak mengandung field sensitif (`nomorIdentitas`, `passwordHash`, `alamatAsal`, `nomorKontak` donatur).

### 5. Risiko & Keputusan yang Memerlukan Konfirmasi User
- **[CHECKPOINT APPROVAL — Kontrak Fitur Variabel]:**
  - `[assumption]` Format file CSV pada `/api/reports/export.csv` menggunakan multi-section CSV (Distribusi, Donasi, Stok, dan Kebutuhan Bantuan) dalam 1 file unduhan sesuai [api.md §4](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/docs/api.md) dan link tunggal di [users/page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/dashboard/users/page.tsx#L169-L176).
  - `[assumption]` Jika `publicPortal: false` (`posko-ringkas`), `GET /api/public/overview` mengembalikan `404`, namun halaman `/` ([page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/page.tsx)) tetap dapat diakses sebagai landing page menuju `/login`.

---

## Fase 5 — Integrasi Frontend, Penyesuaian Mock Data & Hardening

### 1. Tujuan & Cakupan SRS
- Memastikan seluruh halaman UI terintegrasi penuh dengan API backend tanpa data statis/mock yang menyesatkan (`FR-CFG-02`, `FR-CFG-03`, `NFR-01..05`).
- Menyelaraskan perilaku UI saat fitur nonaktif (termasuk fallback statis di [page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/page.tsx#L56-L234) dan dukungan bahasa `en` untuk `posko-ngo`).

### 2. Daftar Deliverable & File Target
- Audit & penyesuaian terbatas pada UI (hanya jika ditemukan mismatch dengan kontrak API/SRS):
  - `src/app/page.tsx` — Pastikan data statis `DISASTER_NODES`/`FALLBACK_NEEDS` tidak tampil seolah-olah data *live* ketika `publicPortal: false` atau ketika API DB sukses mengembalikan data kosong.
  - `src/app/dashboard/*` & `src/app/portal/page.tsx` — Verifikasi seluruh pesan error, tipe response, dan gating fitur (`expiryTracking`, `vulnerablePriority`, `cashDonation`, `digitalSignature`, `contactPerson`).
  - `[optional]` Penyesuaian teks i18n pada halaman dashboard bila `posko-ngo` (`language: "en"`) perlu terjemahan penuh di luar sidebar.

### 3. Prasyarat & Dependensi
- Fase 1–4 selesai.

### 4. Kriteria Selesai & Verifikasi (Binary Pass/Fail)
- `npm run lint` keluar dengan kode `0`.
- `npm run build` (`prisma generate && next build`) keluar dengan kode `0` tanpa error TypeScript maupun bundling.
- Verifikasi end-to-end manual/browser pada varian `posko-ringkas` dan `posko-terpadu` menunjukkan tidak ada `404` tak terduga atau console error.

### 5. Risiko & Keputusan yang Memerlukan Konfirmasi User
- **[CHECKPOINT APPROVAL — Modifikasi UI & i18n]:**
  - Konfirmasi sebelum mengubah [page.tsx](file:///c:/Users/DELL%203420/Documents/jun/RPLSD/pengelolaan-donasi/src/app/page.tsx) terkait perilaku fallback statis saat DB kosong atau `publicPortal: false`.
  - Konfirmasi cakupan `FR-CFG-03` (`language: "en"`): apakah cukup sidebar + navigasi (`app-shell.tsx`) atau seluruh label form/tabel halaman dashboard perlu di-i18n-kan.

---

## Fase 6 — Pengujian Otomatis (Vitest) & Verifikasi Multi-Varian SPL

### 1. Tujuan & Cakupan SRS
- Memenuhi `NFR-08` (pengujian otomatis Vitest dengan keterlacakan ID SRS untuk seluruh kebutuhan `Must` dan validator SPL `FR-CFG-01`) dan kesiapan `NFR-09` (multi-konfigurasi dari satu repositori).

### 2. Daftar Deliverable & File Target
- `src/lib/spl/__tests__/validator.test.ts` — Menguji 3 konfigurasi valid (`posko-ringkas`, `posko-terpadu`, `posko-ngo`) serta pelanggaran `C1`, `C2`, `C3`, `C4`, grup OR, dan grup XOR (`FR-CFG-01`).
- `src/lib/__tests__/business-rules.test.ts` — Menguji logika bisnis inti & keterlacakan SRS:
  - `FR-DON-01` (Donasi `LAYAK` menambah stok, `PERLU_SORTIR` tidak menambah sebelum diverifikasi)
  - `FR-PRO-01` & `FR-PRO-02` (validasi saldo `DonasiUang`, `KebutuhanBantuan`, transisi final `DITERIMA`)
  - `FR-DST-01` (validasi stok cukup & larangan lintas posko)
  - `FR-POS-02` (pembatasan cakupan `Posko Tunggal`)
  - `FR-CFG-02` (feature guard mengembalikan `404 FEATURE_DISABLED`)

### 3. Prasyarat & Dependensi
- Fase 1–5 selesai.

### 4. Kriteria Selesai & Verifikasi (Binary Pass/Fail)
- `npm test` (`vitest run`) keluar dengan kode `0` dan **100% test suite lulus** tanpa skipped test.
- `npm run build` dan `npm run lint` tetap hijau setelah test ditambahkan.
- Uji smoke startup untuk ketiga nilai `PRODUCT_CONFIG` (`posko-ringkas`, `posko-terpadu`, `posko-ngo`) berhasil lolos validasi `FR-CFG-01`.

### 5. Risiko & Keputusan yang Memerlukan Konfirmasi User
- **[CHECKPOINT APPROVAL — Strategi Pengujian]:**
  - `[assumption]` Pengujian unit/integrasi Vitest menggunakan mock Prisma atau test database terpisah? (Jika memakai test DB terpisah, perlu `DATABASE_URL` test agar tidak menimpa data seed lokal).
