# PoskoLog — Lini Produk Pengelolaan Donasi & Logistik Posko Bencana

**PoskoLog** adalah aplikasi web berbasis *Software Product Line* (SPL) untuk pengelolaan donasi dan logistik bantuan di posko pengungsian bencana pada fase tanggap darurat. Dibangun dari **satu basis kode** yang dapat menghasilkan beberapa varian produk berbeda hanya dengan mengganti file konfigurasi produk (`PRODUCT_CONFIG`).

---

## Anggota Kelompok

| NIM | Nama | Peran |
| :--- | :--- | :--- |
| `10223035` | **Egi Julian** | Frontend & UI/UX Engineer |
| `10223087` | **Ahmad Fawazi** | Backend & Database Engineer |
| `10223102` | **Akmal Nursalim** | System Analyst, SRS & QA |

---

## Produk Live (Cloud Deployment)

> **Status deployment:** kedua konfigurasi produk sudah di-*deploy* ke Vercel dari satu repositori yang sama sebagai **dua proyek terpisah**. Setiap proyek memakai nilai `PRODUCT_CONFIG` dan `AUTH_SECRET` sendiri serta database PostgreSQL (Neon) yang terpisah — lihat bagian [Deployment ke Vercel (Dua Produk Live)](#deployment-ke-vercel-dua-produk-live).

| Varian Produk | Konfigurasi (`PRODUCT_CONFIG`) | Link Web Live | Ringkasan Fitur Aktif |
| :--- | :--- | :--- | :--- |
| **P1: Posko Darurat Ringkas** | `posko-ringkas` | https://poskolog-ringkas.vercel.app/ | Fitur Inti, Donasi Barang, Stok Dasar, Distribusi Dasar, Posko Tunggal, Bahasa Indonesia |
| **P2: Posko Utama Terpadu** | `posko-terpadu` | https://posko-terpadu.vercel.app/ | Seluruh Fitur Inti + Multi-Posko, Donasi Uang, ContactPerson, Kebutuhan Bantuan, Pengadaan Pemasok, Kedaluwarsa Stok, TTD Digital, Prioritas Rentan, Ekspor CSV, Portal Publik |

Varian ketiga, **P3: Posko Logistik NGO** (`posko-ngo`), tersedia sebagai konfigurasi produk yang valid (Posko Tunggal, Bahasa Inggris, tanpa ContactPerson dan tanpa TTD digital), tetapi tidak termasuk dua produk live yang diwajibkan untuk Tugas 2.

---

## Status Implementasi dan Catatan Keterbatasan

- **Cakupan fitur:** seluruh kebutuhan fungsional Inti dan fitur variabel telah diimplementasikan pada kode sumber (basis data, REST API, dan antarmuka).
- **`FR-CFG-03` (Bahasa Antarmuka) — Sebagian:** kamus bahasa Indonesia/Inggris sudah diterapkan pada navigasi dan label umum kerangka aplikasi (`src/lib/i18n.ts`), sedangkan konten halaman dashboard masih menggunakan Bahasa Indonesia.
- **Deployment live (`NFR-09`):** sudah dilakukan; **P1** dan **P2** live di dua URL publik terpisah (lihat tabel Produk Live) sebagai dua proyek Vercel dari basis kode yang sama, masing-masing dengan `PRODUCT_CONFIG` dan database PostgreSQL yang terpisah.
- **Seed sadar-produk:** `npm run db:seed` membaca `PRODUCT_CONFIG` sehingga data awal mengikuti varian — P1 (`posko-ringkas`) hanya membuat satu posko, dua akun petugas (Panitia dan Relawan), tanpa donasi uang, tanpa kebutuhan bantuan/pemasok, dan tanpa akun ContactPerson.
- **Feature guard per varian:** pada varian dengan `cashDonation=false`, endpoint donasi uang (pencatatan, verifikasi, dan riwayat) ditolak `404 FEATURE_DISABLED`/disaring; pada mode Posko Tunggal, daftar posko pada data bencana dan daftar pengguna dibatasi ke posko utama serta peran `CONTACT_PERSON` disembunyikan.
- **Pengujian otomatis (`NFR-08`):** `npm test` menjalankan **25 pengujian Vitest (7 berkas)** untuk validator konfigurasi SPL, *feature guard*, pembatasan cakupan posko tunggal, kamus bahasa, pemantauan kedaluwarsa, saldo donasi uang, sinkronisasi status kebutuhan bantuan, rencana seed sadar-produk, serta guard API (donasi uang, cakupan posko tunggal, filter peran ContactPerson) dengan Prisma di-*mock*. Pengujian alur API end-to-end terhadap lingkungan live belum diotomatiskan.
- **Keterlacakan ID kebutuhan:** lihat [`docs/keterlacakan.md`](docs/keterlacakan.md) untuk pemetaan ID `FR-*`/`NFR-*` ke berkas implementasi dan pengujian.

---

## Akun Demo (Untuk Pengujian)

Tersedia satu akun per peran petugas (semua memakai kata sandi `password123`):

| Peran | Email | Kata Sandi | Akses Utama |
| :--- | :--- | :--- | :--- |
| **Panitia** | `panitia@poskolog.id` | `password123` | Akses penuh operasional, pengguna, pengadaan, ekspor CSV |
| **ContactPerson (Narahubung)** | `cp@poskolog.id` | `password123` | Kebutuhan bantuan, penerimaan donasi, narahubung publik |
| **Relawan** | `relawan@poskolog.id` | `password123` | Data pengungsi, stok, distribusi |

> Catatan: akun **ContactPerson** (`cp@poskolog.id`) hanya tersedia pada produk yang mengaktifkan fitur `contactPerson`, yaitu **P2: Posko Utama Terpadu** (`posko-terpadu`). Pada varian **P1** (`posko-ringkas`) dan **P3** (`posko-ngo`), fitur `contactPerson` bernilai `false` sehingga akun tersebut ditolak saat login (`403`), peran ContactPerson disaring dari sesi, dan tidak ditampilkan pada daftar pengguna. Seed mengikuti `PRODUCT_CONFIG`: pada P1 hanya akun **Panitia** dan **Relawan** yang dibuat (tanpa akun ContactPerson, posko lapangan, maupun donasi uang). Jika database P1 masih memakai seed lama, jalankan ulang seed pada database baru atau abaikan akun ContactPerson yang ada.

---

## Cara Menjalankan Secara Lokal

1. **Clone repositori & install dependensi:**
   ```bash
   npm install
   ```
2. **Salin file environment & nyalakan PostgreSQL (opsional via Docker):**
   ```bash
   cp .env.example .env
   docker compose up -d
   ```
   Ganti `AUTH_SECRET` di `.env` dengan string acak minimal 32 karakter (jangan pakai nilai bawaan contoh).
3. **Migrasi skema database & isi data awal (seed):**
   ```bash
   npx prisma db push
   npm run db:seed
   ```
   `npm run db:seed` membaca `PRODUCT_CONFIG` dari `.env` dan hanya membuat data awal yang sesuai varian (mis. `posko-ringkas` tanpa posko lapangan, donasi uang, atau akun ContactPerson). Proyek ini memakai `prisma db push` (tidak ada folder `prisma/migrations`).
4. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000`.

5. **Jalankan pengujian otomatis (Vitest):**
   ```bash
   npm test
   ```
6. **(Opsional) Regenerasi `docs/SRS.pdf` dari `docs/SRS.md` (butuh Edge/Chrome + koneksi internet untuk CDN):**
   ```bash
   node scripts/generate-srs-pdf.mjs
   ```

---

## Cara Mengganti Konfigurasi Produk (SPL)

Ubah nilai `PRODUCT_CONFIG` pada file `.env` (atau Environment Variables di Vercel):

- `PRODUCT_CONFIG="posko-ringkas"` → Menjalankan varian **P1: Posko Darurat Ringkas**
- `PRODUCT_CONFIG="posko-terpadu"` → Menjalankan varian **P2: Posko Utama Terpadu**
- `PRODUCT_CONFIG="posko-ngo"` → Menjalankan varian **P3: Posko Logistik NGO (Bahasa Inggris)**

Konfigurasi lengkap masing-masing produk didefinisikan pada folder [`config/products/`](config/products/).

---

## Deployment ke Vercel (Dua Produk Live)

Kedua produk live di-*deploy* dari repositori yang sama sebagai **dua proyek Vercel terpisah**. Masing-masing proyek wajib memiliki **database PostgreSQL sendiri** (Neon/Supabase), nilai `PRODUCT_CONFIG` sendiri, dan `AUTH_SECRET` sendiri.

| Proyek Vercel | URL | `PRODUCT_CONFIG` | Database | `AUTH_SECRET` |
| :--- | :--- | :--- | :--- | :--- |
| `poskolog-ringkas` | https://poskolog-ringkas.vercel.app/ | `posko-ringkas` | DB-1 (khusus P1) | unik per proyek |
| `posko-terpadu` | https://posko-terpadu.vercel.app/ | `posko-terpadu` | DB-2 (khusus P2) | unik per proyek |

Environment Variables yang diperlukan di setiap proyek Vercel:

| Variabel | Nilai |
| :--- | :--- |
| `DATABASE_URL` | Connection string **pooled** database proyek tersebut (`pgbouncer=true` untuk Neon). String **direct** hanya untuk `prisma db push` dan seed dari laptop. |
| `AUTH_SECRET` | String acak ≥ 32 karakter, **berbeda** per proyek. Hasilkan dengan `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Jangan biarkan kosong karena kode memiliki fallback yang tertulis di repositori. |
| `PRODUCT_CONFIG` | `posko-ringkas` untuk P1, `posko-terpadu` untuk P2. Jangan memakai tanda kutip di Vercel. |

Langkah menyiapkan database tiap proyek (dijalankan sekali dari laptop, di folder repositori):

```powershell
# Database P1 — wajib override PRODUCT_CONFIG karena .env lokal berisi posko-terpadu
$env:DATABASE_URL = "postgresql://...direct...DB-P1..."
$env:PRODUCT_CONFIG = "posko-ringkas"
npx prisma db push
npm run db:seed
Remove-Item Env:DATABASE_URL, Env:PRODUCT_CONFIG

# Database P2
$env:DATABASE_URL = "postgresql://...direct...DB-P2..."
$env:PRODUCT_CONFIG = "posko-terpadu"
npx prisma db push
npm run db:seed
Remove-Item Env:DATABASE_URL, Env:PRODUCT_CONFIG
```

Variabel shell (`DATABASE_URL`, `PRODUCT_CONFIG`) menimpa nilai di `.env` lokal. Seed mencetak konfigurasi yang dipakai, misalnya `[Seed] Konfigurasi produk aktif: posko-ringkas (...)` — pastikan konfigurasi tersebut sesuai proyek yang dituju. Setelah Environment Variables diubah, lakukan **Redeploy** pada proyek terkait.

Verifikasi pasca-deploy:

- `GET /api/config` mengembalikan `id` sesuai varian (`posko-ringkas` / `posko-terpadu`).
- Jumlah posko di dashboard: P1 hanya 1 posko, P2 2 posko.
- ID posko (dan ID pengguna) pada kedua proyek **berbeda** — bukti bahwa database sudah terpisah.
- Pada P1, `/api/public/overview`, `/api/procurements`, `/api/needs`, dan `/api/reports/export.csv` membalas `404 FEATURE_DISABLED`; login `cp@poskolog.id` ditolak `403`.

---

## Daftar Isi Dokumentasi (`docs/`)

- (`docs/SRS.pdf`) — Spesifikasi Kebutuhan Perangkat Lunak (SRS) lengkap, Model Domain, Model Variabilitas, dan Matriks Keterlacakan.
- [`docs/arsitektur.md`](docs/arsitektur.md) — Diagram komponen, arsitektur deployment dua produk live, dan mekanisme variabilitas SPL.
- [`docs/api.md`](docs/api.md) — Dokumentasi REST API `/api/*`.
- [`docs/planning.md`](docs/planning.md) — Rencana iterasi, pembagian tugas anggota kelompok, dan progres yang dicapai.
- [`docs/penggunaan-ai.md`](docs/penggunaan-ai.md) — Dokumentasi proses penggunaan AI, prompt asli, verifikasi, dan refleksi kelompok.
- [`docs/keterlacakan.md`](docs/keterlacakan.md) — Pemetaan ID kebutuhan `FR-*`/`NFR-*` ke berkas implementasi dan pengujian.
- [`docs/qa-checklist.md`](docs/qa-checklist.md) — Daftar periksa pengujian manual (QA) per ID kebutuhan dan konfigurasi produk.
- [`docs/backend/`](docs/backend/) — Dokumentasi teknis backend dan lampiran penggunaan AI backend.
