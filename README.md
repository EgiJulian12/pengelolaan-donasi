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

> **Status deployment:** kedua konfigurasi produk di bawah ini sudah dapat dijalankan dari satu basis kode, tetapi **belum di-deploy ke layanan cloud** pada revisi ini. Setelah deployment dilakukan, tautan publik setiap produk wajib diisi pada tabel ini dan pada bagian About repositori GitHub (satu tautan di kolom **Website**, tautan lainnya di kolom **Description**) beserta nama konfigurasi produknya.

| Varian Produk | Konfigurasi (`PRODUCT_CONFIG`) | Link Web Live | Ringkasan Fitur Aktif |
| :--- | :--- | :--- | :--- |
| **P1: Posko Darurat Ringkas** | `posko-ringkas` | _(belum di-deploy)_ | Fitur Inti, Donasi Barang, Stok Dasar, Distribusi Dasar, Posko Tunggal, Bahasa Indonesia |
| **P2: Posko Utama Terpadu** | `posko-terpadu` | _(belum di-deploy)_ | Seluruh Fitur Inti + Multi-Posko, Donasi Uang, ContactPerson, Kebutuhan Bantuan, Pengadaan Pemasok, Kedaluwarsa Stok, TTD Digital, Prioritas Rentan, Ekspor CSV, Portal Publik |

Varian ketiga, **P3: Posko Logistik NGO** (`posko-ngo`), tersedia sebagai konfigurasi produk yang valid (Posko Tunggal, Bahasa Inggris, tanpa ContactPerson dan tanpa TTD digital), tetapi tidak termasuk dua produk live yang diwajibkan untuk Tugas 2.

---

## Status Implementasi dan Catatan Keterbatasan

- **Cakupan fitur:** seluruh kebutuhan fungsional Inti dan fitur variabel telah diimplementasikan pada kode sumber (basis data, REST API, dan antarmuka).
- **`FR-CFG-03` (Bahasa Antarmuka) — Sebagian:** kamus bahasa Indonesia/Inggris sudah diterapkan pada navigasi dan label umum kerangka aplikasi (`src/lib/i18n.ts`), sedangkan konten halaman dashboard masih menggunakan Bahasa Indonesia.
- **Deployment live (`NFR-09`):** belum dilakukan; tautan publik belum tersedia (lihat bagian Produk Live di atas).
- **Pengujian otomatis (`NFR-08`):** `npm test` menjalankan pengujian Vitest untuk validator konfigurasi SPL, *feature guard*, pembatasan cakupan posko tunggal, kamus bahasa, pemantauan kedaluwarsa, saldo donasi uang, dan sinkronisasi status kebutuhan bantuan. Pengujian alur API end-to-end akan dilengkapi setelah lingkungan live tersedia.
- **Keterlacakan ID kebutuhan:** lihat [`docs/keterlacakan.md`](docs/keterlacakan.md) untuk pemetaan ID `FR-*`/`NFR-*` ke berkas implementasi dan pengujian.

---

## Akun Demo (Untuk Pengujian)

Tersedia satu akun per peran petugas (semua memakai kata sandi `password123`):

| Peran | Email | Kata Sandi | Akses Utama |
| :--- | :--- | :--- | :--- |
| **Panitia** | `panitia@poskolog.id` | `password123` | Akses penuh operasional, pengguna, pengadaan, ekspor CSV |
| **ContactPerson (Narahubung)** | `cp@poskolog.id` | `password123` | Kebutuhan bantuan, penerimaan donasi, narahubung publik |
| **Relawan** | `relawan@poskolog.id` | `password123` | Data pengungsi, stok, distribusi |

> Catatan: akun **ContactPerson** (`cp@poskolog.id`) hanya dapat digunakan pada produk yang mengaktifkan fitur `contactPerson`, yaitu **P2: Posko Utama Terpadu** (`posko-terpadu`). Pada varian **P1** (`posko-ringkas`) dan **P3** (`posko-ngo`), fitur `contactPerson` bernilai `false` sehingga login dengan akun tersebut ditolak (`403`) dan peran ContactPerson disaring dari sesi. Jika database masih memakai seed lama (`petugas@poskolog.id`), jalankan ulang seed pada database baru atau gunakan akun demo di atas yang sudah ada di database.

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
3. **Migrasi skema database & isi data awal (seed):**
   ```bash
   npx prisma db push
   npm run db:seed
   ```
4. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000`.

5. **Jalankan pengujian otomatis (Vitest):**
   ```bash
   npm test
   ```
6. **(Opsional) Regenerasi `docs/SRS.pdf` dari `docs/SRS.md`:**
   ```bash
   python scripts/generate-srs-pdf.py
   ```

---

## Cara Mengganti Konfigurasi Produk (SPL)

Ubah nilai `PRODUCT_CONFIG` pada file `.env` (atau Environment Variables di Vercel):

- `PRODUCT_CONFIG="posko-ringkas"` → Menjalankan varian **P1: Posko Darurat Ringkas**
- `PRODUCT_CONFIG="posko-terpadu"` → Menjalankan varian **P2: Posko Utama Terpadu**
- `PRODUCT_CONFIG="posko-ngo"` → Menjalankan varian **P3: Posko Logistik NGO (Bahasa Inggris)**

Konfigurasi lengkap masing-masing produk didefinisikan pada folder [`config/products/`](config/products/).

---

## Daftar Isi Dokumentasi (`docs/`)

- [`docs/SRS.md`](docs/SRS.md) (dan `docs/SRS.pdf`) — Spesifikasi Kebutuhan Perangkat Lunak (SRS) lengkap, Model Domain, Model Variabilitas, dan Matriks Keterlacakan.
- [`docs/arsitektur.md`](docs/arsitektur.md) — Diagram komponen, target deployment cloud, dan mekanisme variabilitas SPL.
- [`docs/api.md`](docs/api.md) — Dokumentasi REST API `/api/*`.
- [`docs/planning.md`](docs/planning.md) — Rencana iterasi, pembagian tugas anggota kelompok, dan progres yang dicapai.
- [`docs/penggunaan-ai.md`](docs/penggunaan-ai.md) — Dokumentasi proses penggunaan AI, prompt asli, verifikasi, dan refleksi kelompok.
- [`docs/keterlacakan.md`](docs/keterlacakan.md) — Pemetaan ID kebutuhan `FR-*`/`NFR-*` ke berkas implementasi dan pengujian.
- [`docs/qa-checklist.md`](docs/qa-checklist.md) — Daftar periksa pengujian manual (QA) per ID kebutuhan dan konfigurasi produk.
- [`docs/laporan-tugas-2.md`](docs/laporan-tugas-2.md) — Laporan audit kesesuaian Tugas 2 dan narasi pengembangan.
- [`docs/backend/`](docs/backend/) — Dokumentasi teknis backend dan lampiran penggunaan AI backend.
