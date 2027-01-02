# Dokumentasi Penggunaan AI — Pengembangan Backend PoskoLog

Dokumen ini mencatat secara rinci pemanfaatan *Artificial Intelligence* (AI) selama proses audit, perencanaan, implementasi, pengujian, hingga *debugging* integrasi backend **PoskoLog**. Untuk spesifikasi teknis dan arsitektur backend yang dihasilkan, lihat [dokumentasi-backend.md](../../docs/backend/dokumentasi-backend.md).

---

## 1. Model AI yang Digunakan

- **Model AI:** **Gemini 4 Hydrogen**, mode penalaran **Medium** (ID model pada harness: `gemini-4-hydrogen-medium`)
- **Peran dalam Proyek:** Bertindak sebagai *Senior Backend & Systems Architect* dan *Backend Implementation Agent* yang melakukan audit codebase berbasis bukti, menyusun rencana implementasi bertahap, menulis skema Prisma, modul SPL, seluruh REST API `/api/*`, *unit test* Vitest, serta menelusuri bug integrasi antarmuka.

---

## 2. Penjelasan Tools & Agent Harness

Pengembangan backend dijalankan menggunakan **Antigravity AI Coding Agent** dengan *built-in tools* berikut:

| Nama Tool | Kategori | Penjelasan & Penggunaan Konkret di Proyek |
| :--- | :--- | :--- |
| **`read_file`** | Inspeksi Kode & Dokumen | Membaca `docs/SRS.md`, `docs/api.md`, `docs/arsitektur.md`, `docs/planning.md`, `package.json`, `docker-compose.yml`, `config/products/*.json`, serta seluruh halaman UI di `src/app/` dan `src/components/` agar kontrak JSON backend cocok dengan kebutuhan frontend. |
| **`write_file`** | Pembuatan File Baru | Membuat artifact audit & rencana implementasi, `prisma/schema.prisma`, `prisma/seed.ts`, modul `src/lib/*`, 17 route handler di `src/app/api/*`, `src/middleware.ts`, `src/instrumentation.ts`, file pengujian Vitest, dan dokumentasi di `docs/backend/`. |
| **`edit_file`** | Modifikasi File Terarah | Mengubah `src/instrumentation.ts` (menggunakan *dynamic import* agar tidak masuk Edge bundle), memindahkan helper domain dari `route.ts` ke `src/lib/domain-helpers.ts` agar lolos Next.js typecheck, serta memperbarui skema Zod di `src/app/api/disasters/route.ts`. |
| **`run_command`** | Eksekusi Terminal (PowerShell) | Menjalankan perintah inspeksi *read-only* (`Get-ChildItem`, `Select-String`, `git status`, `Test-NetConnection`), generate Prisma (`npm run db:generate`), pemeriksaan tipe (`npx tsc --noEmit`), *production build* (`npm run build`), dan pengujian otomatis (`npm test`). |
| **`update_steps`** | Manajemen Progres | Menampilkan daftar langkah terstruktur (6 fase implementasi) beserta status progres (`pending`, `in_progress`, `done`). |
| **`update_focus`** | Pelaporan Status | Memperbarui ringkasan aktivitas saat beralih antar-fase (audit, penulisan skema, API, build, dan pengujian). |
| **`manage_task`** | Manajemen Background Task | Membatalkan atau mengelola perintah terminal yang berjalan di latar belakang bila diperlukan. |

---

## 3. Skill & Alur Kerja (*Workflow*)

Pada sesi pengembangan backend ini tidak ada *plugin/skill* eksternal tambahan yang diaktifkan; seluruh pekerjaan mengikuti **3 tahap alur kerja terstruktur**:
1. **Audit Teknis *Read-Only*** (ringkasan pada Sesi 1 di bawah) — Memverifikasi kondisi codebase aktual terhadap `docs/SRS.md` tanpa mengubah repositori.
2. **Perencanaan Bertahap dengan Checkpoint Persetujuan** (ringkasan pada Sesi 2 di bawah) — Menyusun 6 fase berurutan sesuai dependensi teknis sebelum menulis kode.
3. **Implementasi, Verifikasi Build/Test & Debugging Integrasi** — Membangun kode per fase, memverifikasi dengan `npm run build` dan `npm test`, serta memperbaiki ketidaksesuaian kontrak UI-API.

---

## 4. Lampiran Percakapan dengan AI (Dari Awal Pembahasan Backend)

Berikut adalah rangkaian percakapan lengkap (prompt pengguna dan ringkasan hasil respons AI) sejak awal pembahasan audit hingga implementasi dan dokumentasi backend:

### Sesi 1 — Audit Teknis & Crosscheck SRS vs Codebase
- **Prompt Pengguna:**
  > *Role: Senior Backend & Systems Architect. Pelajari seluruh codebase untuk memetakan progres dan kondisi sistem saat ini, lalu pelajari spesifikasi backend di `docs/SRS.md` (serta `docs/api.md`, `docs/arsitektur.md`, `docs/planning.md`). Lakukan crosscheck menyeluruh dalam mode READ-ONLY dan sajikan hasilnya dalam Artifact laporan analisis.*
- **Respons & Hasil AI:**
  - AI memeriksa `package.json`, `docker-compose.yml`, `config/products/*.json`, seluruh `src/app/` dan `src/components/`.
  - Ditemukan bahwa seluruh halaman frontend sudah ada, namun layer backend (`prisma/`, `src/app/api/`, `src/lib/`, `src/instrumentation.ts`, `src/middleware.ts`, dan test Vitest) belum ada di repositori.
  - AI menghasilkan artifact laporan analisis *read-only* dan mengajukan 4 pertanyaan terbuka sebelum tahap *planning*.

---

### Sesi 2 — Penyusunan Rencana Implementasi Bertahap
- **Prompt Pengguna:**
  > *Lanjutkan dari hasil Artifact crosscheck SRS vs codebase pada sesi ini. Susun Artifact Rencana Implementasi (Implementation Plan) untuk melanjutkan pengembangan backend proyek ini secara bertahap (fase demi fase) hingga siap terintegrasi penuh dengan frontend yang sudah ada. Mode PLANNING ONLY.*
- **Respons & Hasil AI:**
  - AI menyusun rencana 6 fase berurutan (artifact rencana implementasi):
    1. Fase 1: Pondasi SPL, Konfigurasi Produk & Skema Database (`prisma/`, `src/lib/spl/`, `src/instrumentation.ts`).
    2. Fase 2: Autentikasi, Sesi, RBAC, Config API & i18n Core (`src/lib/auth.ts`, `src/middleware.ts`, `/api/config`, `/api/auth/*`, `/api/users`).
    3. Fase 3: Core Domain APIs (`/api/disasters`, `/api/shelters`, `/api/refugees`, `/api/items`, `/api/donations`, `/api/distributions`).
    4. Fase 4: Fitur Variabel Lanjutan, Pelaporan & Portal Publik (`/api/needs`, `/api/procurements`, `/api/reports/*`, `/api/public/*`).
    5. Fase 5: Integrasi Frontend, Penyesuaian Mock & Hardening.
    6. Fase 6: Pengujian Otomatis Vitest & Verifikasi Multi-Varian SPL.

---

### Sesi 3 — Persetujuan Rencana & Eksekusi Implementasi (Fase 1–6)
- **Aksi Pengguna:**
  > *User menyetujui dokumen rencana implementasi.*
- **Respons & Hasil AI:**
  - AI mengimplementasikan seluruh Fase 1–6 secara berurutan:
    - Membuat `prisma/schema.prisma` (18 entitas & 9 enum) dan `prisma/seed.ts`.
    - Membuat modul SPL (`types.ts`, `validator.ts`, `guards.ts`, `scope.ts`, `instrumentation.ts`), `auth.ts`, `middleware.ts`, `i18n.ts`, `needs-sync.ts`, dan `domain-helpers.ts`.
    - Membuat 17 grup endpoint REST API di `src/app/api/*`.
    - Membuat 2 file test Vitest (`validator.test.ts` & `business-rules.test.ts`).
    - Memperbaiki error build Webpack (`node:fs` di Edge runtime via *dynamic import* di `src/instrumentation.ts`) dan error tipe Next.js Route Handler (memindahkan `computeExpiryStatus` & `getAvailableCashBalance` ke `src/lib/domain-helpers.ts`).
    - Verifikasi akhir: `npm run build` lulus (exit code `0`) dan `npm test` lulus (11/11 pengujian lulus).

---

### Sesi 4 — Penelusuran Bug Integrasi UI (`POST /api/disasters` 400 Bad Request)
- **Prompt Pengguna:**
  > `telusuri error ini di halaman dashboard/shelters, error dari api/disasters 400 bad request` *(disertai tangkapan layar UI yang menampilkan pesan: `namaWilayah: Required; kecamatan: Required; kabupatenKota: Required; provinsi: Required; kondisiAksesJalan: Required`)*
- **Respons & Hasil AI:**
  - AI memeriksa `src/app/dashboard/shelters/page.tsx` dan menemukan bahwa frontend mengirim data wilayah sebagai objek bersarang `wilayah: { ... }`, sedangkan `CreateDisasterSchema` di `src/app/api/disasters/route.ts` mengharapkan field *flat* di level atas.
  - AI memperbarui `CreateDisasterSchema` agar menerima baik objek bersarang `wilayah: { ... }` maupun format *flat*, lalu memverifikasi dengan `npx tsc --noEmit` (exit code `0`).

---

### Sesi 5 — Penyusunan Dokumentasi Backend & Penggunaan AI
- **Prompt Pengguna 1:**
  > `buatkan dokumentasi backend yang telah dikerjakan berdasarkan kebutuhan dan penggunaan ai (model, tools dan skill yg telah digunakan untuk pengembangan backend ini, simpan di docs/backend`
- **Prompt Pengguna 2:**
  > `pisahkan penggunaan ai menjadi dokumentasi sendiri, jelaskan model tools yang digunakan, serta lampirkan percakapan dengan ai dari awal pembahasan pengembangan backend ini`
- **Respons & Hasil AI:**
  - AI memisahkan dokumentasi menjadi dua file terstruktur di `docs/backend/`:
    - [dokumentasi-backend.md](../../docs/backend/dokumentasi-backend.md) — Dokumentasi teknis backend berdasarkan SRS.
    - [penggunaan-ai-backend.md](../../docs/backend/penggunaan-ai-backend.md) — Dokumentasi khusus model AI, penjelasan detail *tools*, *workflow*, serta lampiran percakapan dari awal pembahasan pengembangan backend.

---

### Sesi 6 — Audit Deployment Live, Pemisahan Database, dan Perbaikan Guard per Varian (31 Desember 2026)
- **Prompt Pengguna:**
  > `saya ingin mendeploy project ini, kalau ga salah ini ada web dengan scope yang berbeda kan, nah bagaimana cara deploy nya untuk kedua web dan database nya`
  > `https://poskolog-ringkas.vercel.app/` — `https://posko-terpadu.vercel.app/` — `saya ingin kamu sekalian cek lagi apakah ada yang salah, terutama kayaknya database nya ini salah`
  > `oke kerjakan langkah 4` — `readme belum kamu update jadi terbaru, update dulu sebelum saya push` — `untuk struktur saya ingin kamu sesuaikan dengan ini terutama dalam berkas docs yang .md ...`
- **Respons & Hasil AI:**
  - Memeriksa kedua URL live dan menemukan bukti bahwa P1 dan P2 masih memakai **satu database Neon yang sama** (ID posko/pengguna identik, donasi P2 muncul di P1) serta `AUTH_SECRET` belum diset (token dengan secret fallback diterima `200`).
  - Menyusun tutorial pemisahan database dan `AUTH_SECRET` per proyek Vercel, serta memperbarui `README.md` (tautan live, bagian *Deployment ke Vercel*, status `NFR-09`).
  - Mengimplementasikan perbaikan kode: seed sadar-produk (`prisma/seed-plan.ts`, `prisma/seed.ts`), guard donasi uang pada `GET`/`PATCH /api/donations`, cakupan posko tunggal pada `GET /api/disasters`, filter peran `CONTACT_PERSON` pada `GET /api/users`, penghapusan data mock pada beranda `src/app/page.tsx`, dan 8 pengujian baru (`seed-plan.test.ts` 3 pengujian, `spl-guards.test.ts` 5 pengujian) sehingga total menjadi **25 pengujian / 7 berkas**.
  - Menyesuaikan dokumen `docs/*.md` dengan struktur referensi Tugas 2 (SRS, arsitektur, planning, api, penggunaan-ai, keterlacakan, QA checklist) dan memulihkan `docs/SRS.md` yang sebelumnya terhapus di working tree.
  - Verifikasi: `npx tsc --noEmit` lulus, `npm test` 25/25 lulus, `npm run build` lulus.

---

### Sesi 7 — Revisi Dosen: Donasi Satu Popup & Bukti Transfer (2 Januari 2027)
- **Prompt Pengguna:**
  > `ada revisi dari dosen saya ... 3. Disaat Donasi , tambahkan untuk upload foto bukti transfer, dan bagaimana caranya supaya hanya ada satu pop up saja, jangan ada beberapa next page jika ingin mengirim, menurut dosen saya itu ribet, buat dalam satu halaman / pop up saja semua`
  > `sekalian update penggunaan AI.md histori terbaru atau yang belum masuk masukan beberapa`
- **Respons & Hasil AI:**
  - Menambah kolom `buktiTransfer` pada model `DonasiUang` di `prisma/schema.prisma` dan meregenerasi Prisma Client (penerapan ke database dilakukan dengan `npm run db:push` setelah PostgreSQL aktif).
  - Memperluas `POST /api/public/donate` agar menerima seluruh data pengajuan sekaligus (kurir/resi/tanggal kirim untuk barang; bank pengirim, nama pengirim, referensi, tanggal transfer, dan foto bukti transfer untuk uang) serta langsung menyimpan status `MENUNGGU_PETUGAS`. Validasi data URL gambar dipusatkan di `src/lib/image-data.ts`; `GET` pelacakan publik dan `PATCH` konfirmasi juga mendukung `buktiTransfer`.
  - Memperluas `POST /api/donations` agar pencatatan donasi uang oleh petugas menerima `buktiTransfer` opsional.
  - Memperbarui log penggunaan AI utama (`docs/penggunaan-ai.md`) dengan Sesi 7 dan memperbarui dokumentasi backend ini.
  - Verifikasi: `npx tsc --noEmit` lulus, `npm test` 25/25 lulus, `npm run build` lulus.
