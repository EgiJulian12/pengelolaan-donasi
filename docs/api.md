# Dokumentasi REST API — PoskoLog

Seluruh endpoint berada di bawah prefix `/api` menggunakan format `application/json`.  
Endpoint terproteksi memerlukan cookie sesi autentikasi yang diperoleh dari `POST /api/auth/login`.

## Format Error Standar

```json
{
  "error": "INSUFFICIENT_STOCK",
  "message": "Stok barang tidak mencukupi untuk distribusi ini."
}
```

Status HTTP yang digunakan: `400` (Validasi gagal), `401` (Belum login), `403` (Peran tidak berwenang), `404` (Data tidak ditemukan atau fitur nonaktif di konfigurasi produk), `409` (Konflik aturan bisnis), `500` (Konfigurasi produk tidak valid / galat internal), `503` (Database tidak tersedia pada endpoint publik).

Kode error yang sering muncul: `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `FEATURE_DISABLED`, `CONFLICT`, `INSUFFICIENT_STOCK`, `INSUFFICIENT_DONATION_BALANCE`, `CROSS_SHELTER_DISTRIBUTION`, `SHELTER_SCOPE_VIOLATION`, `INVALID_STATUS_TRANSITION`, `INVALID_PRODUCT_CONFIG`.

---

## 1. Autentikasi & Konfigurasi SPL

| Metode & Endpoint | Akses | Fitur | Keterangan |
| :--- | :--- | :--- | :--- |
| `POST /api/auth/login` | Publik | Inti | Login dengan `{ email, password }`, mengembalikan profil petugas dan mengatur cookie sesi. |
| `POST /api/auth/logout` | Petugas | Inti | Menghapus cookie sesi aktif. |
| `GET /api/auth/me` | Petugas | Inti | Mengambil data petugas yang sedang login. |
| `GET /api/config` | Publik | Inti | Mengembalikan konfigurasi produk aktif (`id`, `name`, `tagline`, `features` termasuk `language`) yang telah lolos validasi `FR-CFG-01`. |

---

## 2. Bencana, Wilayah, Posko & Pengungsi

| Metode & Endpoint | Akses | Fitur | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET, POST, PATCH /api/disasters` | Panitia / Semua | Inti | Melihat atau menambah kejadian `Bencana` beserta `Wilayah` terdampak. `PATCH` memperbarui data `Bencana` dan/atau `Wilayah`. |
| `GET, POST, PATCH /api/shelters` | Panitia / Semua | Inti / Multi-Posko | Mengelola data `Posko`. Pada mode `Posko Tunggal`, hanya mengelola 1 posko aktif; permintaan ke posko lain ditolak `409 SHELTER_SCOPE_VIOLATION`. |
| `GET, POST, PATCH /api/refugees` | Panitia, Relawan | Inti / Prioritas Rentan | Mendata, mengubah, dan mencari `Pengungsi` (filter `?q=` untuk nama/NIK, `?kelompokRentan=`, `?rentan=true`). `kelompokRentan` hanya disimpan bila fitur `vulnerablePriority` aktif. |
| `GET, POST, PATCH /api/needs` | Panitia, ContactPerson | Identifikasi Kebutuhan | Mengelola daftar `KebutuhanBantuan` posko beserta status pemenuhan. Mengembalikan `404` jika fitur nonaktif. |

---

## 3. Donasi, Stok, Pengadaan & Distribusi

| Metode & Endpoint | Akses | Fitur | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET, POST /api/items` | Panitia, Relawan | Inti / Kedaluwarsa | Melihat `Stok` per posko (dengan status `AMAN`/`MENDEKATI`/`KEDALUWARSA`) dan menambah katalog `BarangLogistik`. Flag `apakahMudahKedaluwarsa` hanya disimpan bila fitur `expiryTracking` aktif. |
| `GET, POST, PATCH /api/donations` | Panitia, ContactPerson | Inti / Donasi Uang | Mencatat `DonasiBarang` (otomatis menambah `Stok` jika `LAYAK`; `tanggalKedaluwarsa` wajib untuk barang mudah kedaluwarsa saat `expiryTracking` aktif) dan `DonasiUang` (jika fitur aktif). `PATCH` memverifikasi kelayakan donasi barang (mis. komitmen donasi publik `PERLU_SORTIR` → `LAYAK` otomatis menambah `Stok`; `LAYAK` bersifat final). |
| `GET, POST, PATCH /api/procurements` | Panitia | Pengadaan ke Pemasok | Mengelola `Pemasok` (payload `POST { type: "SUPPLIER", ... }`) dan `Pengadaan`. `POST` wajib menyertakan `kebutuhanBantuanId` yang cocok dengan posko & barang (`NEED_REQUIRED`/`NEED_MISMATCH`) dan memvalidasi saldo `DonasiUang`. Status `DITERIMA` otomatis menambah `Stok` dan bersifat final (`409 INVALID_STATUS_TRANSITION`). |
| `GET, POST /api/distributions` | Panitia, Relawan | Inti / TTD Digital | Mencatat `Distribusi` ke `Pengungsi` dan otomatis mengurangi `Stok` secara atomik. `tandaTanganAtauParafPenerima` harus berupa data URL `data:image/...` dan hanya disimpan bila `digitalSignature` aktif. |

### Contoh Request `POST /api/donations` (Donasi Barang)

```json
{
  "poskoId": "clx...",
  "jenisDonasi": "BARANG",
  "donatur": {
    "namaDonatur": "Komunitas Peduli Tasik",
    "jenisDonatur": "KOMUNITAS",
    "nomorKontak": "081234567890",
    "alamatAsal": "Tasikmalaya"
  },
  "barangLogistikId": "clx...",
  "jumlahBarang": 20,
  "satuan": "Dus",
  "kondisiKelayakan": "LAYAK",
  "tanggalKedaluwarsa": "2027-06-30",
  "catatanPenerimaan": "Diserahkan langsung ke posko utama"
}
```

---

## 4. Pelaporan, Pengguna & Portal Publik

| Metode & Endpoint | Akses | Fitur | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET /api/reports/summary` | Semua Petugas | Inti | Ringkasan statistik pengungsi, stok, donasi masuk, pengadaan, distribusi, dan `recentDistributions` (5 distribusi terkini). |
| `GET /api/reports/export.csv` | Panitia | Ekspor Laporan CSV | Mengunduh rekap CSV (`text/csv`) berisi bagian distribusi, penerimaan donasi, stok terkini, dan (bila aktif) kebutuhan bantuan. Mendukung parameter `from` & `to` (ISO/`YYYY-MM-DD`). |
| `GET, POST, PATCH /api/users` | Panitia | Inti | Mengelola akun `Petugas`, peran (`PANITIA`, `CONTACT_PERSON`, `RELAWAN`), dan atribut spesialisasi (jabatan, wewenang pengadaan, saluran komunikasi, jam siaga, area layanan donatur, area tugas lapangan, keahlian khusus). Peran `CONTACT_PERSON` ditolak `400 FEATURE_DISABLED` bila fitur `contactPerson` nonaktif. |
| `GET /api/public/overview` | Publik | Portal Transparansi | Ringkasan kebutuhan mendesak, statistik donasi/distribusi, `catalog` barang, `contactPersons` (hanya bila fitur `contactPerson` aktif), dan `features` tanpa data sensitif pengungsi. |
| `POST /api/public/donate` | Publik | Portal Transparansi | Pengajuan donasi publik (barang wajib menyertakan `barangLogistikId` & `jumlahBarang`; dicatat sebagai `PERLU_SORTIR` untuk diverifikasi petugas). |
