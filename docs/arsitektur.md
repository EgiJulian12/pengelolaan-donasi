# Arsitektur Sistem — PoskoLog (SPL)

## 1. Gambaran Umum Arsitektur

**PoskoLog** dibangun sebagai aplikasi web *monolith* modern berbasis **Next.js (App Router)** dengan pola **Software Product Line (SPL)** terkonfigurasi (*config-driven*). Seluruh varian produk (seperti *Posko Ringkas* dan *Posko Terpadu*) berasal dari **satu basis kode** yang sama. Perbedaan fitur diaktifkan atau dinonaktifkan melalui file konfigurasi JSON di `config/products/` yang dipilih lewat variabel lingkungan `PRODUCT_CONFIG`.

```mermaid
flowchart TB
    subgraph Repo["Satu Basis Kode (GitHub Repository)"]
        CFG["config/products/*.json<br/>(posko-ringkas, posko-terpadu, posko-ngo)"]
        VAL["SPL Validator & Feature Guard<br/>(src/lib/spl/)"]
        UI["Frontend Next.js + Tailwind + shadcn/ui + Framer Motion"]
        API["REST API Route Handlers (/api/*)"]
        ORM["Prisma ORM"]
    end

    subgraph Cloud["Target Cloud Deployment (2 Produk Live Terpisah)"]
        V1["Deployment 1: Posko Ringkas<br/>PRODUCT_CONFIG=posko-ringkas"]
        V2["Deployment 2: Posko Terpadu<br/>PRODUCT_CONFIG=posko-terpadu"]
        DB1[("PostgreSQL 15<br/>DB Posko Ringkas")]
        DB2[("PostgreSQL 15<br/>DB Posko Terpadu")]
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

> **Catatan status (29 Desember 2026):** diagram di atas menggambarkan target arsitektur *deployment*. Pada tanggal tersebut kedua produk belum di-*deploy* ke layanan *cloud*; setelah deployment dilakukan, tautan publik masing-masing produk dicantumkan pada `README.md` dan bagian About repositori GitHub.

---

## 2. Teknologi yang Digunakan

| Komponen | Teknologi | Peran dalam Sistem |
| :--- | :--- | :--- |
| **Framework Fullstack** | Next.js 15+ (App Router) & TypeScript | Menyediakan rendering halaman UI dan REST API dalam satu proyek terpadu. |
| **Styling & Komponen** | Tailwind CSS + shadcn/ui + Lucide Icons | Antarmuka bersih, responsif (*mobile-first* ≥ 360 px hingga desktop), dan konsisten. |
| **Animasi & Visualisasi** | Framer Motion + Recharts | Transisi halaman/modal/kartu yang halus serta grafik stok dan donasi interaktif. |
| **Backend & Validasi** | Next.js Route Handlers + Zod + bcryptjs | Endpoint REST JSON dengan validasi skema input dan autentikasi hash kata sandi. |
| **Database & ORM** | PostgreSQL 15 + Prisma ORM | Penyimpanan relasional untuk 18 entitas domain dengan transaksi atomik pada stok & pengadaan. |
| **Testing** | Vitest | Pengujian otomatis validator SPL (`FR-CFG-01`) dan aturan bisnis inti. |
| **Hosting** | Vercel + PostgreSQL Terkelola (Neon/Supabase) | *Auto-deploy* dari GitHub menjadi 2+ produk live dengan URL publik terpisah. |

---

## 3. Mekanisme Variabilitas SPL

1. **File Konfigurasi Produk (`config/products/*.json`):**  
   Mendefinisikan daftar fitur aktif (`cashDonation`, `contactPerson`, `needsAssessment`, `procurement`, `expiryTracking`, `digitalSignature`, `recordRecipient`, `vulnerablePriority`, `csvExport`, `publicPortal`), pilihan grup XOR (`shelterScale`, `language`), dan grup OR (`recordRecipient` / `digitalSignature`).
2. **Validator Startup & Request (`FR-CFG-01`):**  
   Fungsi `validateProductConfig()` memverifikasi aturan grup OR/XOR dan 4 batasan lintas-pohon (`C1–C4`). Validasi dijalankan saat startup lewat `src/instrumentation.ts`; bila tidak valid, server menolak berjalan dengan galat eksplisit. Setiap *request* API juga melewati `configGuard()` yang membalas `500 INVALID_PRODUCT_CONFIG` bila konfigurasi gagal dimuat.
3. **Feature Guard pada API (`FR-CFG-02`):**  
   Setiap endpoint milik fitur opsional memanggil `requireFeature('namaFitur')` di awal *handler*. Jika fitur nonaktif, API langsung membalas HTTP `404` dengan kode `FEATURE_DISABLED`. Fitur `contactPerson` ditegakkan pula pada sesi (`getActiveSession`, login) dan manajemen pengguna (`/api/users`).
4. **Pembatasan Lingkup Posko Tunggal (`FR-POS-02`):**  
   Helper `src/lib/spl/scope.ts` (`resolvePoskoScope` untuk GET dan `validatePoskoScope` untuk POST/PATCH) membatasi data operasional dan laporan ke posko utama saat `shelterScale = SINGLE`; permintaan ke posko lain ditolak `409 SHELTER_SCOPE_VIOLATION`.
5. **Adaptasi UI Dinamis:**  
   Frontend membaca konfigurasi aktif dari server / `GET /api/config`, menyembunyikan item sidebar, tab, dan tombol fitur yang tidak aktif sehingga pengalaman pengguna bersih sesuai varian produknya.
6. **Sinkronisasi Otomatis Kebutuhan Bantuan:**  
   Helper `src/lib/needs-sync.ts` (`syncNeedStatusForStock`) dipanggil dalam transaksi yang sama saat stok bertambah (donasi `LAYAK`, verifikasi donasi, pengadaan `DITERIMA`) untuk menaikkan `KebutuhanBantuan.statusPemenuhan` sesuai ketersediaan stok.
