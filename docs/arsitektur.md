# Arsitektur Sistem — PoskoLog (SPL)

## 1. Gambaran Umum Arsitektur

**PoskoLog** dibangun sebagai aplikasi web *monolith* modern berbasis **Next.js (App Router)** dengan pola **Software Product Line (SPL)** terkonfigurasi (*config-driven*). Seluruh varian produk (seperti *Posko Ringkas* dan *Posko Terpadu*) berasal dari **satu basis kode** yang sama. Perbedaan fitur diaktifkan atau dinonaktifkan melalui file konfigurasi JSON di `config/products/` yang dipilih lewat variabel lingkungan `PRODUCT_CONFIG`.

```mermaid
flowchart TB
    subgraph Repo["Satu Basis Kode (GitHub Repository)"]
        CFG["config/products/*.json<br/>(posko-ringkas, posko-terpadu, posko-ngo)"]
        VAL["SPL Validator & Feature Guard<br/>(src/lib/spl/)"]
        UI["Frontend Next.js + Tailwind CSS + Framer Motion + Recharts"]
        API["REST API Route Handlers (/api/*)"]
        ORM["Prisma ORM"]
    end

    subgraph Cloud["Cloud Deployment (2 Produk Live Terpisah di Vercel)"]
        V1["Deployment 1: Posko Ringkas<br/>PRODUCT_CONFIG=posko-ringkas<br/>poskolog-ringkas.vercel.app"]
        V2["Deployment 2: Posko Terpadu<br/>PRODUCT_CONFIG=posko-terpadu<br/>posko-terpadu.vercel.app"]
        DB1[("PostgreSQL (Neon)<br/>DB Posko Ringkas")]
        DB2[("PostgreSQL (Neon)<br/>DB Posko Terpadu")]
    end

    CFG --> VAL
    VAL --> UI
    VAL --> API
    API --> ORM

    Repo --> V1
    Repo --> V2
    V1 --> DB1
    V2 --> DB2
```

> **Catatan status (31 Desember 2026):** kedua produk sudah di-*deploy* ke Vercel sebagai dua proyek terpisah dari repositori yang sama: **P1 (`posko-ringkas`)** di https://poskolog-ringkas.vercel.app/ dan **P2 (`posko-terpadu`)** di https://posko-terpadu.vercel.app/. Masing-masing proyek memiliki Environment Variables sendiri — `PRODUCT_CONFIG`, `DATABASE_URL` (database Neon terpisah), dan `AUTH_SECRET` (nilai acak berbeda). Database P1 dan P2 **tidak boleh** berbagi satu instance agar data operasional tidak bercampur. Langkah rinci ada di `README.md` bagian *Deployment ke Vercel*.

---

## 2. Teknologi yang Digunakan

| Komponen | Teknologi | Peran dalam Sistem |
| :--- | :--- | :--- |
| **Framework Fullstack** | Next.js 15+ (App Router) & TypeScript | Menyediakan rendering halaman UI dan REST API dalam satu proyek terpadu. |
| **Styling & Komponen** | Tailwind CSS + Lucide Icons + komponen kustom (`src/components/ui/`, `src/components/layout/`) | Antarmuka bersih, responsif (*mobile-first* ≥ 360 px hingga desktop), dan konsisten. |
| **Animasi & Visualisasi** | Framer Motion + Recharts + peta radar interaktif (`java-radar-map.tsx`) | Transisi halaman/modal/kartu yang halus, grafik stok dan donasi interaktif, serta peta sebaran bencana 2D/3D. |
| **Backend & Validasi** | Next.js Route Handlers + Zod + bcryptjs + jose | Endpoint REST JSON dengan validasi skema input, hash kata sandi, dan sesi JWT HS256 pada cookie `httpOnly`. |
| **Database & ORM** | PostgreSQL (Neon) + Prisma ORM | Penyimpanan relasional untuk 18 entitas domain dan 10 enumerasi dengan transaksi atomik pada stok, donasi, dan pengadaan. |
| **Testing** | Vitest | Pengujian otomatis validator SPL (`FR-CFG-01`), aturan bisnis inti, rencana seed sadar-produk, dan guard API (25 pengujian, 7 berkas). |
| **Hosting** | Vercel + Neon PostgreSQL | Dua proyek Vercel dari satu repositori dengan `PRODUCT_CONFIG`, `DATABASE_URL`, dan `AUTH_SECRET` sendiri. |

---

## 3. Mekanisme Variabilitas SPL

1. **File Konfigurasi Produk (`config/products/*.json`):**  
   Mendefinisikan daftar fitur aktif (`cashDonation`, `contactPerson`, `needsAssessment`, `procurement`, `expiryTracking`, `digitalSignature`, `recordRecipient`, `vulnerablePriority`, `csvExport`, `publicPortal`), pilihan grup XOR (`shelterScale`, `language`), dan grup OR (`recordRecipient` / `digitalSignature`).
2. **Validator Startup & Request (`FR-CFG-01`):**  
   Fungsi `validateProductConfig()` memverifikasi aturan grup OR/XOR dan 4 batasan lintas-pohon (`C1–C4`). Validasi dijalankan saat startup lewat `src/instrumentation.ts`; bila tidak valid, server menolak berjalan dengan galat eksplisit. Setiap *request* API juga melewati `configGuard()` yang membalas `500 INVALID_PRODUCT_CONFIG` bila konfigurasi gagal dimuat.
3. **Feature Guard pada API (`FR-CFG-02`):**  
   Setiap endpoint milik fitur opsional memanggil `requireFeature('namaFitur')` di awal *handler*. Jika fitur nonaktif, API langsung membalas HTTP `404` dengan kode `FEATURE_DISABLED`. Fitur `contactPerson` ditegakkan pula pada sesi (`getActiveSession`, login), manajemen pengguna (`/api/users` — peran disaring dan akun CP disembunyikan), dan data narahubung publik. Donasi uang (`cashDonation`) juga dijaga pada `PATCH /api/donations` dan disaring dari `GET /api/donations` saat fitur nonaktif.
4. **Pembatasan Lingkup Posko Tunggal (`FR-POS-02`):**  
   Helper `src/lib/spl/scope.ts` (`resolvePoskoScope` untuk GET dan `validatePoskoScope` untuk POST/PATCH) membatasi data operasional dan laporan ke posko utama saat `shelterScale = SINGLE`; permintaan ke posko lain ditolak `409 SHELTER_SCOPE_VIOLATION`. Pembatasan yang sama diterapkan pada relasi `posko` di `GET /api/disasters`.
5. **Adaptasi UI Dinamis:**  
   Frontend membaca konfigurasi aktif dari server / `GET /api/config`, menyembunyikan item sidebar, tab, dan tombol fitur yang tidak aktif sehingga pengalaman pengguna bersih sesuai varian produknya. Beranda (`/`) tidak lagi memakai data bencana/statistik *mock*; data hanya berasal dari `GET /api/public/overview` dan menampilkan status kosong bila fitur `publicPortal` nonaktif atau data belum ada.
6. **Sinkronisasi Otomatis Kebutuhan Bantuan:**  
   Helper `src/lib/needs-sync.ts` (`syncNeedStatusForStock`) dipanggil dalam transaksi yang sama saat stok bertambah (donasi `LAYAK`, verifikasi donasi, pengadaan `DITERIMA`) untuk menaikkan `KebutuhanBantuan.statusPemenuhan` sesuai ketersediaan stok.
7. **Seed Sadar-Produk (`prisma/seed-plan.ts`):**  
   `prisma/seed.ts` membaca `PRODUCT_CONFIG` melalui `loadProductConfig()` lalu menentukan rencana data (`buildSeedPlan`): varian `SINGLE`/non-CP/non-cash tidak mendapat posko lapangan, akun ContactPerson, donasi uang, kebutuhan bantuan, pemasok, atau tanggal kedaluwarsa. Seed mencetak konfigurasi yang dipakai agar operator dapat memastikan varian yang di-seed.
8. **Konfigurasi Deployment Multi-Produk:**  
   Kedua produk dibangun dari repositori yang sama; perbedaan varian hanya berasal dari environment variable `PRODUCT_CONFIG`. `next.config.ts` menyertakan `config/products/*.json` ke trace deployment (`outputFileTracingIncludes`). `AUTH_SECRET` wajib berbeda per proyek; nilai fallback di kode hanya untuk pengembangan lokal. Database dipisah per proyek dan diisi sekali lewat `prisma db push` + `npm run db:seed` dengan override `DATABASE_URL` dan `PRODUCT_CONFIG`.
