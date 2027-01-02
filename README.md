<div align="center">

<!-- Animated Hero Banner -->
<img src="docs/assets/hero-banner.svg" alt="PoskoLog — Lini Produk Pengelolaan Donasi & Logistik Posko Bencana" width="100%" />

<br/><br/>

<!-- Tech Stack & Status Badges -->
<p>
  <a href="https://poskolog-ringkas.vercel.app/"><img src="https://img.shields.io/badge/LIVE_P1-Posko_Ringkas-06b6d4?style=for-the-badge&logo=vercel&logoColor=white" alt="Live P1 Posko Ringkas" /></a>
  <a href="https://posko-terpadu.vercel.app/"><img src="https://img.shields.io/badge/LIVE_P2-Posko_Terpadu-10b981?style=for-the-badge&logo=vercel&logoColor=white" alt="Live P2 Posko Terpadu" /></a>
  <img src="https://img.shields.io/badge/Vitest-25%2F25_Passed_(7_Files)-8b5cf6?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 25 Passed" />
  <img src="https://img.shields.io/badge/Architecture-Software_Product_Line-0ea5e9?style=for-the-badge&logo=blueprint&logoColor=white" alt="Software Product Line" />
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-15.2-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react&logoColor=61dafb" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Prisma-6.5-2d3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/PostgreSQL-Neon-336791?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Framer_Motion-12-ff0055?style=flat-square&logo=framer&logoColor=white" alt="Framer Motion" />
</p>

<!-- Quick Navigation Bar -->
<p>
  <a href="#anggota-kelompok">👥 Tim</a> •
  <a href="#produk-live-cloud-deployment">🚀 Produk Live</a> •
  <a href="#matriks-variabilitas-spl">🧩 Matriks SPL</a> •
  <a href="#status-implementasi-dan-catatan-keterbatasan">📊 Status &amp; QA</a> •
  <a href="#akun-demo-untuk-pengujian">🔐 Akun Demo</a> •
  <a href="#cara-menjalankan-secara-lokal">💻 Jalankan Lokal</a> •
  <a href="#deployment-ke-vercel-dua-produk-live">☁️ Deploy Vercel</a> •
  <a href="#daftar-isi-dokumentasi-docs">📚 Dokumentasi</a>
</p>

</div>

> **PoskoLog** adalah aplikasi web berbasis *Software Product Line* (SPL) untuk pengelolaan donasi dan logistik bantuan di posko pengungsian bencana pada fase tanggap darurat. Dibangun dari **satu basis kode** yang dapat menghasilkan beberapa varian produk berbeda hanya dengan mengganti file konfigurasi produk (`PRODUCT_CONFIG`).

<p align="center">
  <img src="docs/assets/divider-pulse.svg" alt="" width="100%" />
</p>

<a id="anggota-kelompok"></a>
## 👥 Anggota Kelompok

<table>
  <thead>
    <tr>
      <th align="center">NIM</th>
      <th align="left">Nama</th>
      <th align="left">Peran</th>
      <th align="center">Fokus Kontribusi</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center"><code>10223035</code></td>
      <td><strong>Egi Julian</strong></td>
      <td>Frontend &amp; UI/UX Engineer</td>
      <td align="center"><img src="https://img.shields.io/badge/UI%2FUX_%26_Client-06b6d4?style=flat-square" alt="Frontend" /></td>
    </tr>
    <tr>
      <td align="center"><code>10223087</code></td>
      <td><strong>Ahmad Fawazi</strong></td>
      <td>Backend &amp; Database Engineer</td>
      <td align="center"><img src="https://img.shields.io/badge/API_%26_Prisma_SPL-10b981?style=flat-square" alt="Backend" /></td>
    </tr>
    <tr>
      <td align="center"><code>10223102</code></td>
      <td><strong>Akmal Nursalim</strong></td>
      <td>System Analyst, SRS &amp; QA</td>
      <td align="center"><img src="https://img.shields.io/badge/SRS_%26_Quality_Assurance-8b5cf6?style=flat-square" alt="QA" /></td>
    </tr>
  </tbody>
</table>

<p align="center">
  <img src="docs/assets/divider-pulse.svg" alt="" width="100%" />
</p>

<a id="produk-live-cloud-deployment"></a>
## 🚀 Produk Live (Cloud Deployment)

> [!IMPORTANT]
> **Status deployment:** kedua konfigurasi produk sudah di-*deploy* ke Vercel dari satu repositori yang sama sebagai **dua proyek terpisah**. Setiap proyek memakai nilai `PRODUCT_CONFIG` dan `AUTH_SECRET` sendiri serta database PostgreSQL (Neon) yang terpisah — lihat bagian [Deployment ke Vercel (Dua Produk Live)](#deployment-ke-vercel-dua-produk-live).

<!-- Animated Architecture Flow Diagram -->
<p align="center">
  <img src="docs/assets/spl-architecture.svg" alt="Arsitektur Software Product Line PoskoLog & Dual Cloud Deployment" width="100%" />
</p>

<table>
  <thead>
    <tr>
      <th align="left">Varian Produk</th>
      <th align="center">Konfigurasi (<code>PRODUCT_CONFIG</code>)</th>
      <th align="center">Link Web Live</th>
      <th align="left">Ringkasan Fitur Aktif</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>
        <strong>P1: Posko Darurat Ringkas</strong><br/>
        <sub>Fokus operasi cepat posko tunggal fase tanggap awal</sub>
      </td>
      <td align="center"><code>posko-ringkas</code></td>
      <td align="center">
        <a href="https://poskolog-ringkas.vercel.app/"><img src="https://img.shields.io/badge/Buka_Live_P1-06b6d4?style=for-the-badge&logo=vercel&logoColor=white" alt="Buka P1" /></a><br/>
        <sub><a href="https://poskolog-ringkas.vercel.app/">poskolog-ringkas.vercel.app</a></sub>
      </td>
      <td>Fitur Inti, Donasi Barang, Stok Dasar, Distribusi Dasar, Posko Tunggal, Bahasa Indonesia</td>
    </tr>
    <tr>
      <td>
        <strong>P2: Posko Utama Terpadu</strong><br/>
        <sub>Solusi lengkap koordinasi multi-posko &amp; transparansi publik</sub>
      </td>
      <td align="center"><code>posko-terpadu</code></td>
      <td align="center">
        <a href="https://posko-terpadu.vercel.app/"><img src="https://img.shields.io/badge/Buka_Live_P2-10b981?style=for-the-badge&logo=vercel&logoColor=white" alt="Buka P2" /></a><br/>
        <sub><a href="https://posko-terpadu.vercel.app/">posko-terpadu.vercel.app</a></sub>
      </td>
      <td>Seluruh Fitur Inti + Multi-Posko, Donasi Uang, ContactPerson, Kebutuhan Bantuan, Pengadaan Pemasok, Kedaluwarsa Stok, TTD Digital, Prioritas Rentan, Ekspor CSV, Portal Publik</td>
    </tr>
  </tbody>
</table>

> [!NOTE]
> Varian ketiga, **P3: Posko Logistik NGO** (`posko-ngo`), tersedia sebagai konfigurasi produk yang valid (Posko Tunggal, Bahasa Inggris, tanpa ContactPerson dan tanpa TTD digital), tetapi tidak termasuk dua produk live yang diwajibkan untuk Tugas 2.

<a id="matriks-variabilitas-spl"></a>
<details>
<summary><b>🧩 Lihat Matriks Perbandingan Fitur Antar Varian (<code>config/products/*.json</code>)</b></summary>
<br/>

| Fitur / Parameter SPL | P1 (`posko-ringkas`) | P2 (`posko-terpadu`) | P3 (`posko-ngo`) |
| :--- | :---: | :---: | :---: |
| Skala Posko (`shelterScale`) | `SINGLE` | `MULTI` | `SINGLE` |
| Bahasa Antarmuka (`language`) | `id` | `id` | `en` |
| Pencatatan Penerima (`recordRecipient`) | ✅ | ✅ | ✅ |
| Donasi Uang (`cashDonation`) | ❌ | ✅ | ✅ |
| Narahubung (`contactPerson`) | ❌ | ✅ | ❌ |
| Penilaian Kebutuhan (`needsAssessment`) | ❌ | ✅ | ✅ |
| Pengadaan Pemasok (`procurement`) | ❌ | ✅ | ✅ |
| Pemantauan Kedaluwarsa (`expiryTracking`) | ❌ | ✅ | ✅ |
| Tanda Tangan Digital (`digitalSignature`) | ❌ | ✅ | ❌ |
| Prioritas Kelompok Rentan (`vulnerablePriority`) | ❌ | ✅ | ✅ |
| Ekspor Laporan CSV (`csvExport`) | ❌ | ✅ | ✅ |
| Portal Transparansi Publik (`publicPortal`) | ❌ | ✅ | ✅ |

</details>

<p align="center">
  <img src="docs/assets/divider-pulse.svg" alt="" width="100%" />
</p>

<a id="status-implementasi-dan-catatan-keterbatasan"></a>
## 📊 Status Implementasi dan Catatan Keterbatasan

| Aspek | Status | Ringkasan Implementasi &amp; Catatan |
| :--- | :---: | :--- |
| **Cakupan Fitur Inti &amp; Variabel** | ✅ Lengkap | Seluruh kebutuhan fungsional Inti dan fitur variabel telah diimplementasikan pada kode sumber (basis data, REST API, dan antarmuka). |
| **`FR-CFG-03` (Bahasa Antarmuka)** | 🟡 Sebagian | Kamus bahasa Indonesia/Inggris sudah diterapkan pada navigasi dan label umum kerangka aplikasi (`src/lib/i18n.ts`), sedangkan konten halaman dashboard masih menggunakan Bahasa Indonesia. |
| **Deployment Live (`NFR-09`)** | ✅ Live | Sudah dilakukan; **P1** dan **P2** live di dua URL publik terpisah (lihat tabel Produk Live) sebagai dua proyek Vercel dari basis kode yang sama, masing-masing dengan `PRODUCT_CONFIG` dan database PostgreSQL yang terpisah. |
| **Seed Sadar-Produk** | ✅ Aktif | `npm run db:seed` membaca `PRODUCT_CONFIG` sehingga data awal mengikuti varian — P1 (`posko-ringkas`) hanya membuat satu posko, dua akun petugas (Panitia dan Relawan), tanpa donasi uang, tanpa kebutuhan bantuan/pemasok, dan tanpa akun ContactPerson. |
| **Feature Guard per Varian** | ✅ Terproteksi | Pada varian dengan `cashDonation=false`, endpoint donasi uang (pencatatan, verifikasi, dan riwayat) ditolak `404 FEATURE_DISABLED`/disaring; pada mode Posko Tunggal, daftar posko pada data bencana dan daftar pengguna dibatasi ke posko utama serta peran `CONTACT_PERSON` disembunyikan. |
| **Pengujian Otomatis (`NFR-08`)** | ✅ 25/25 Lulus | `npm test` menjalankan **25 pengujian Vitest (7 berkas)** untuk validator konfigurasi SPL, *feature guard*, pembatasan cakupan posko tunggal, kamus bahasa, pemantauan kedaluwarsa, saldo donasi uang, sinkronisasi status kebutuhan bantuan, rencana seed sadar-produk, serta guard API (donasi uang, cakupan posko tunggal, filter peran ContactPerson) dengan Prisma di-*mock*. Pengujian alur API end-to-end terhadap lingkungan live belum diotomatiskan. |
| **Keterlacakan ID Kebutuhan** | 📄 Terdokumentasi | Lihat [`docs/keterlacakan.md`](docs/keterlacakan.md) untuk pemetaan ID `FR-*`/`NFR-*` ke berkas implementasi dan pengujian. |

<p align="center">
  <img src="docs/assets/divider-pulse.svg" alt="" width="100%" />
</p>

<a id="akun-demo-untuk-pengujian"></a>
## 🔐 Akun Demo (Untuk Pengujian)

Tersedia satu akun per peran petugas (semua memakai kata sandi `password123`):

| Peran | Email | Kata Sandi | Akses Utama | Ketersediaan Varian |
| :--- | :--- | :--- | :--- | :---: |
| **Panitia** | `panitia@poskolog.id` | `password123` | Akses penuh operasional, pengguna, pengadaan, ekspor CSV | `P1` • `P2` • `P3` |
| **ContactPerson (Narahubung)** | `cp@poskolog.id` | `password123` | Kebutuhan bantuan, penerimaan donasi, narahubung publik | `P2` saja |
| **Relawan** | `relawan@poskolog.id` | `password123` | Data pengungsi, stok, distribusi | `P1` • `P2` • `P3` |

> [!WARNING]
> **Catatan khusus peran `ContactPerson`:** akun **ContactPerson** (`cp@poskolog.id`) hanya tersedia pada produk yang mengaktifkan fitur `contactPerson`, yaitu **P2: Posko Utama Terpadu** (`posko-terpadu`). Pada varian **P1** (`posko-ringkas`) dan **P3** (`posko-ngo`), fitur `contactPerson` bernilai `false` sehingga akun tersebut ditolak saat login (`403`), peran ContactPerson disaring dari sesi, dan tidak ditampilkan pada daftar pengguna. Seed mengikuti `PRODUCT_CONFIG`: pada P1 hanya akun **Panitia** dan **Relawan** yang dibuat (tanpa akun ContactPerson, posko lapangan, maupun donasi uang). Jika database P1 masih memakai seed lama, jalankan ulang seed pada database baru atau abaikan akun ContactPerson yang ada.

<p align="center">
  <img src="docs/assets/divider-pulse.svg" alt="" width="100%" />
</p>

<a id="cara-menjalankan-secara-lokal"></a>
## 💻 Cara Menjalankan Secara Lokal

1. **Clone repositori & install dependensi:**
   ```bash
   npm install
   ```

2. **Salin file environment & nyalakan PostgreSQL (opsional via Docker):**
   ```bash
   cp .env.example .env
   docker compose up -d
   ```
   > [!TIP]
   > Ganti `AUTH_SECRET` di `.env` dengan string acak minimal 32 karakter (jangan pakai nilai bawaan contoh).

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

<p align="center">
  <img src="docs/assets/divider-pulse.svg" alt="" width="100%" />
</p>

<a id="cara-mengganti-konfigurasi-produk-spl"></a>
## ⚙️ Cara Mengganti Konfigurasi Produk (SPL)

Ubah nilai `PRODUCT_CONFIG` pada file `.env` (atau Environment Variables di Vercel):

| Nilai `PRODUCT_CONFIG` | Varian Produk | Karakteristik Utama |
| :--- | :--- | :--- |
| `PRODUCT_CONFIG="posko-ringkas"` | **P1: Posko Darurat Ringkas** | Posko Tunggal, Bahasa Indonesia, fitur inti &amp; donasi barang |
| `PRODUCT_CONFIG="posko-terpadu"` | **P2: Posko Utama Terpadu** | Multi-Posko, Bahasa Indonesia, seluruh fitur aktif |
| `PRODUCT_CONFIG="posko-ngo"` | **P3: Posko Logistik NGO (Bahasa Inggris)** | Posko Tunggal, Bahasa Inggris, tanpa ContactPerson &amp; TTD digital |

Konfigurasi lengkap masing-masing produk didefinisikan pada folder [`config/products/`](config/products/).

<p align="center">
  <img src="docs/assets/divider-pulse.svg" alt="" width="100%" />
</p>

<a id="deployment-ke-vercel-dua-produk-live"></a>
## ☁️ Deployment ke Vercel (Dua Produk Live)

Kedua produk live di-*deploy* dari repositori yang sama sebagai **dua proyek Vercel terpisah**. Masing-masing proyek wajib memiliki **database PostgreSQL sendiri** (Neon/Supabase), nilai `PRODUCT_CONFIG` sendiri, dan `AUTH_SECRET` sendiri.

<table>
  <thead>
    <tr>
      <th align="left">Proyek Vercel</th>
      <th align="left">URL</th>
      <th align="center"><code>PRODUCT_CONFIG</code></th>
      <th align="center">Database</th>
      <th align="center"><code>AUTH_SECRET</code></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>poskolog-ringkas</code></td>
      <td><a href="https://poskolog-ringkas.vercel.app/">https://poskolog-ringkas.vercel.app/</a></td>
      <td align="center"><code>posko-ringkas</code></td>
      <td align="center">DB-1 (khusus P1)</td>
      <td align="center">unik per proyek</td>
    </tr>
    <tr>
      <td><code>posko-terpadu</code></td>
      <td><a href="https://posko-terpadu.vercel.app/">https://posko-terpadu.vercel.app/</a></td>
      <td align="center"><code>posko-terpadu</code></td>
      <td align="center">DB-2 (khusus P2)</td>
      <td align="center">unik per proyek</td>
    </tr>
  </tbody>
</table>

### 🔑 Environment Variables di Setiap Proyek Vercel

| Variabel | Nilai |
| :--- | :--- |
| `DATABASE_URL` | Connection string **pooled** database proyek tersebut (`pgbouncer=true` untuk Neon). String **direct** hanya untuk `prisma db push` dan seed dari laptop. |
| `AUTH_SECRET` | String acak ≥ 32 karakter, **berbeda** per proyek. Hasilkan dengan `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Jangan biarkan kosong karena kode memiliki fallback yang tertulis di repositori. |
| `PRODUCT_CONFIG` | `posko-ringkas` untuk P1, `posko-terpadu` untuk P2. Jangan memakai tanda kutip di Vercel. |

### 🗄️ Menyiapkan Database Tiap Proyek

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

> [!NOTE]
> Variabel shell (`DATABASE_URL`, `PRODUCT_CONFIG`) menimpa nilai di `.env` lokal. Seed mencetak konfigurasi yang dipakai, misalnya `[Seed] Konfigurasi produk aktif: posko-ringkas (...)` — pastikan konfigurasi tersebut sesuai proyek yang dituju. Setelah Environment Variables diubah, lakukan **Redeploy** pada proyek terkait.

### ✅ Verifikasi Pasca-Deploy

- [ ] `GET /api/config` mengembalikan `id` sesuai varian (`posko-ringkas` / `posko-terpadu`).
- [ ] Jumlah posko di dashboard: P1 hanya 1 posko, P2 2 posko.
- [ ] ID posko (dan ID pengguna) pada kedua proyek **berbeda** — bukti bahwa database sudah terpisah.
- [ ] Pada P1, `/api/public/overview`, `/api/procurements`, `/api/needs`, dan `/api/reports/export.csv` membalas `404 FEATURE_DISABLED`; login `cp@poskolog.id` ditolak `403`.

<p align="center">
  <img src="docs/assets/divider-pulse.svg" alt="" width="100%" />
</p>

<a id="daftar-isi-dokumentasi-docs"></a>
## 📚 Daftar Isi Dokumentasi (`docs/`)

| Dokumen | Deskripsi |
| :--- | :--- |
| `docs/SRS.pdf` | Spesifikasi Kebutuhan Perangkat Lunak (SRS) lengkap, Model Domain, Model Variabilitas, dan Matriks Keterlacakan. |
| [`docs/arsitektur.md`](docs/arsitektur.md) | Diagram komponen, arsitektur deployment dua produk live, dan mekanisme variabilitas SPL. |
| [`docs/api.md`](docs/api.md) | Dokumentasi REST API `/api/*`. |
| [`docs/planning.md`](docs/planning.md) | Rencana iterasi, pembagian tugas anggota kelompok, dan progres yang dicapai. |
| [`docs/penggunaan-ai.md`](docs/penggunaan-ai.md) | Dokumentasi proses penggunaan AI, prompt asli, verifikasi, dan refleksi kelompok. |
| [`docs/keterlacakan.md`](docs/keterlacakan.md) | Pemetaan ID kebutuhan `FR-*`/`NFR-*` ke berkas implementasi dan pengujian. |
| [`docs/qa-checklist.md`](docs/qa-checklist.md) | Daftar periksa pengujian manual (QA) per ID kebutuhan dan konfigurasi produk. |
| [`docs/backend/`](docs/backend/) | Dokumentasi teknis backend dan lampiran penggunaan AI backend. |

<br/>

<div align="center">
  <img src="docs/assets/footer-banner.svg" alt="PoskoLog — Tanggap Darurat Terstruktur dari Satu Basis Kode" width="100%" />
</div>
