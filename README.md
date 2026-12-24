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

*(Silakan isi URL publik setelah deploy ke Vercel selesai)*

| Varian Produk | Konfigurasi (`PRODUCT_CONFIG`) | Link Web Live | Ringkasan Fitur Aktif |
| :--- | :--- | :--- | :--- |
| **P1: Posko Darurat Ringkas** | `posko-ringkas` | `[URL_LIVE_POSKO_RINGKAS]` | Fitur Inti, Donasi Barang, Stok Dasar, Distribusi Dasar, Posko Tunggal, Bahasa Indonesia |
| **P2: Posko Utama Terpadu** | `posko-terpadu` | `[URL_LIVE_POSKO_TERPADU]` | Seluruh Fitur Inti + Multi-Posko, Donasi Uang, ContactPerson, Kebutuhan Bantuan, Pengadaan Pemasok, Kedaluwarsa Stok, TTD Digital, Prioritas Rentan, Ekspor CSV, Portal Publik |

---

## Akun Demo (Untuk Pengujian)

Tersedia satu akun per peran petugas (semua memakai kata sandi `password123`):

| Peran | Email | Kata Sandi | Akses Utama |
| :--- | :--- | :--- | :--- |
| **Panitia** | `panitia@poskolog.id` | `password123` | Akses penuh operasional, pengguna, pengadaan, ekspor CSV |
| **ContactPerson (Narahubung)** | `cp@poskolog.id` | `password123` | Kebutuhan bantuan, penerimaan donasi, narahubung publik |
| **Relawan** | `relawan@poskolog.id` | `password123` | Data pengungsi, stok, distribusi |

> Catatan: jika database masih memakai seed lama (`petugas@poskolog.id`), jalankan ulang seed pada database baru atau login memakai akun di atas yang sudah ada di database.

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
- [`docs/arsitektur.md`](docs/arsitektur.md) — Diagram komponen, deployment cloud, dan mekanisme variabilitas SPL.
- [`docs/api.md`](docs/api.md) — Dokumentasi REST API `/api/*`.
- [`docs/planning.md`](docs/planning.md) — Rencana iterasi dan pembagian tugas anggota kelompok.
- [`docs/penggunaan-ai.md`](docs/penggunaan-ai.md) — Dokumentasi proses penggunaan AI, prompt asli, verifikasi, dan refleksi kelompok.
