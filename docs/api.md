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
| `GET, POST, PATCH /api/disasters` | Panitia / Semua | Inti | Melihat atau menambah kejadian `Bencana` beserta `Wilayah` terdampak. `PATCH` memperbarui data `Bencana` dan/atau `Wilayah`. Pada mode `Posko Tunggal`, relasi `posko` yang dikembalikan `GET` hanya posko utama. |
| `GET, POST, PATCH /api/shelters` | Panitia / Semua | Inti / Multi-Posko | Mengelola data `Posko`. Pada mode `Posko Tunggal`, hanya mengelola 1 posko aktif; permintaan ke posko lain ditolak `409 SHELTER_SCOPE_VIOLATION`. |
| `GET, POST, PATCH /api/refugees` | Panitia, Relawan | Inti / Prioritas Rentan | Mendata, mengubah, dan mencari `Pengungsi` (filter `?q=` untuk nama/NIK, `?kelompokRentan=`, `?rentan=true`). `kelompokRentan` hanya disimpan bila fitur `vulnerablePriority` aktif. |
| `GET, POST, PATCH /api/needs` | Panitia, ContactPerson | Identifikasi Kebutuhan | Mengelola daftar `KebutuhanBantuan` posko beserta status pemenuhan. Mengembalikan `404` jika fitur nonaktif. |

---

## 3. Donasi, Stok, Pengadaan & Distribusi

| Metode & Endpoint | Akses | Fitur | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET, POST /api/items` | Panitia, Relawan | Inti / Kedaluwarsa | Melihat `Stok` per posko (dengan status `AMAN`/`MENDEKATI`/`KEDALUWARSA`) dan menambah katalog `BarangLogistik`. Flag `apakahMudahKedaluwarsa` hanya disimpan bila fitur `expiryTracking` aktif. |
| `GET, POST, PATCH /api/donations` | Panitia, ContactPerson | Inti / Donasi Uang | Mencatat `DonasiBarang` (otomatis menambah `Stok` jika `LAYAK`; `tanggalKedaluwarsa` wajib untuk barang mudah kedaluwarsa saat `expiryTracking` aktif) dan `DonasiUang` (jika fitur aktif; pada varian `cashDonation=false` ditolak `404 FEATURE_DISABLED`). Keduanya otomatis berstatus `TERVERIFIKASI`. `PATCH` memverifikasi kelayakan donasi barang (`{ id, kondisiKelayakan }`, mis. `PERLU_SORTIR` → `LAYAK` otomatis menambah `Stok`; `LAYAK` bersifat final) atau memverifikasi pengajuan donasi publik yang berstatus `MENUNGGU_PETUGAS` (`{ id, aksi: "TERIMA", kondisiKelayakan? }` / `{ id, aksi: "TOLAK", catatanVerifikasi? }`). Verifikasi donasi `UANG` ditolak `404 FEATURE_DISABLED` bila `cashDonation=false`. `GET` mengembalikan `{ donations, cashBalance, pendingPublicDonations }`; saat `cashDonation=false`, hanya donasi `BARANG` yang dikembalikan dan `cashBalance` bernilai `0`. |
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
| `GET, POST, PATCH /api/users` | Panitia | Inti | Mengelola akun `Petugas`, peran (`PANITIA`, `CONTACT_PERSON`, `RELAWAN`), dan atribut spesialisasi (jabatan, wewenang pengadaan, saluran komunikasi, jam siaga, area layanan donatur, area tugas lapangan, keahlian khusus). Peran `CONTACT_PERSON` ditolak `400 FEATURE_DISABLED` bila fitur `contactPerson` nonaktif. Saat `contactPerson=false`, `GET` menyaring peran `CONTACT_PERSON` dari setiap pengguna dan tidak mengembalikan akun yang hanya memegang peran tersebut. |
| `GET /api/public/overview` | Publik | Portal Transparansi | Ringkasan kebutuhan mendesak, statistik donasi/distribusi, `catalog` barang, `contactPersons` (hanya bila fitur `contactPerson` aktif), `features`, serta data rekening tujuan donasi (`namaBank`, `nomorRekening`, `namaPemilikRekening`) tiap posko tanpa data sensitif pengungsi. |
| `POST /api/public/donate` | Publik | Portal Transparansi | Pengajuan donasi publik satu langkah (form satu popup): barang wajib `barangLogistikId`, `jumlahBarang`, serta `kurir`/`nomorResi?`/`tanggalKirim?`; uang wajib `nominalUang`, `bankPengirim`, `namaPengirim`, dan foto `buktiTransfer` (data URL gambar terkompresi) beserta `nomorReferensi?`/`tanggalTransfer?`. Bila detail kirim/transfer diisi, status langsung `MENUNGGU_PETUGAS`; jika tidak, `MENUNGGU_DONOR`. Respons menyertakan `receiptNo`, `statusKonfirmasi`, dan untuk donasi uang `rekening` tujuan transfer. |
| `GET /api/public/donate?receiptNo=...` | Publik | Portal Transparansi | Melacak status pengajuan donasi berdasarkan nomor tanda terima (status, detail pengiriman/transfer termasuk `buktiTransfer`, hasil verifikasi petugas). |
| `PATCH /api/public/donate` | Publik | Portal Transparansi | Konfirmasi lanjutan (kompatibilitas) dari donatur: `{ receiptNo, action: "KONFIRMASI", kurir, nomorResi?, tanggalKirim? }` untuk barang, `{ receiptNo, action: "KONFIRMASI", bankPengirim, namaPengirim, nomorReferensi?, tanggalTransfer?, buktiTransfer? }` untuk uang, atau `{ receiptNo, action: "BATAL" }`. Mengubah status `MENUNGGU_DONOR` → `MENUNGGU_PETUGAS` (atau `DIBATALKAN`). |

### Alur Konfirmasi Donasi Publik

| Status `Donasi.statusKonfirmasi` | Arti | Siapa yang mengubah |
| :--- | :--- | :--- |
| `MENUNGGU_DONOR` | Pengajuan dibuat; donor belum mengirim barang / belum transfer | Sistem (saat `POST /api/public/donate` tanpa detail kirim/transfer) |
| `MENUNGGU_PETUGAS` | Donor sudah mengisi pengiriman barang (kurir/resi/tanggal) atau transfer (bank/nama pengirim/referensi/tanggal + foto bukti transfer) | Donatur (`POST /api/public/donate` alur satu langkah, atau `PATCH /api/public/donate`) |
| `TERVERIFIKASI` | Petugas sudah menerima barang di posko (menambah stok bila `LAYAK`) atau memverifikasi dana masuk (menambah saldo) | Petugas (`PATCH /api/donations` dengan `{ id, aksi: "TERIMA", kondisiKelayakan? }`) |
| `DIBATALKAN` | Pengajuan dibatalkan donatur atau ditolak petugas | Donatur (`action: "BATAL"`) atau Petugas (`aksi: "TOLAK"`) |

Statistik transparansi publik (`totalBarangDiterima`, `totalDonasiUang`) dan saldo dana posko hanya menghitung donasi berstatus `TERVERIFIKASI`. Pencatatan donasi langsung oleh petugas (`POST /api/donations`) otomatis berstatus `TERVERIFIKASI`. Pada varian dengan `cashDonation=false`, donasi `UANG` tidak ditampilkan pada `GET /api/donations` dan verifikasinya ditolak `404 FEATURE_DISABLED`; pada varian dengan `publicPortal=false`, seluruh endpoint `/api/public/*` membalas `404 FEATURE_DISABLED`.

### Konfigurasi Rekening Tujuan Donasi Uang

`PATCH /api/shelters` (dan `POST /api/shelters` untuk posko baru) menerima field opsional `namaBank`, `nomorRekening`, `namaPemilikRekening`. Nilai ini ditampilkan pada form donasi uang di beranda (`/`), Portal Publik (`/portal`), respons `POST /api/public/donate`, dan disimpan sebagai snapshot pada `DonasiUang.rekeningTujuan`.
