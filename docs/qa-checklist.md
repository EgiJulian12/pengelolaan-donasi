# Daftar Periksa Pengujian Manual (QA) — PoskoLog

Dokumen ini disusun oleh peran *System Analyst, SRS & QA* sebagai panduan verifikasi manual sebelum dan sesudah *deployment*. Skenario dikelompokkan berdasarkan ID kebutuhan pada [`docs/SRS.md`](SRS.md) dan konfigurasi produk pada `config/products/`.

## 1. Persiapan Lingkungan

1. Salin `.env.example` menjadi `.env`, lalu atur `DATABASE_URL`, `AUTH_SECRET`, dan `PRODUCT_CONFIG`.
2. Jalankan `docker compose up -d` (atau siapkan PostgreSQL 15).
3. Jalankan `npx prisma db push` dan `npm run db:seed`.
4. Jalankan `npm run dev`, lalu buka `http://localhost:3000`.
5. Ulangi langkah 1–4 dengan `PRODUCT_CONFIG` berbeda (`posko-ringkas`, `posko-terpadu`, `posko-ngo`) untuk memverifikasi variabilitas. Seed mengikuti `PRODUCT_CONFIG`; gunakan database terpisah per varian agar data tidak bercampur.

## 2. Skenario Pengujian Fungsional

| No | ID Kebutuhan | Skenario | Hasil yang Diharapkan | Status |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `FR-CFG-01` | Set `PRODUCT_CONFIG` ke nama berkas yang tidak ada | Server gagal memuat konfigurasi; API membalas `500 INVALID_PRODUCT_CONFIG` | Belum diuji manual |
| 2 | `FR-CFG-02` | Pada `posko-ringkas`, akses `/api/needs`, `/api/procurements`, `/api/reports/export.csv`, `/api/public/overview` | Masing-masing membalas `404 FEATURE_DISABLED`; menu terkait tersembunyi di UI | Terverifikasi pada live (31 Desember 2026) |
| 2a | `FR-CFG-02` | Pada `posko-ringkas`, `GET /api/donations` dan `PATCH /api/donations` untuk donasi `UANG` | Riwayat donasi `UANG` tidak tampil; verifikasi donasi `UANG` ditolak `404 FEATURE_DISABLED` | Terverifikasi otomatis (`spl-guards.test.ts`) |
| 3 | `FR-CFG-03` | Jalankan `posko-ngo` (`language: "en"`) | Navigasi dan label umum berbahasa Inggris; konten halaman dashboard masih Bahasa Indonesia (status parsial) | Belum diuji manual |
| 4 | `FR-POS-01` | Login sebagai Panitia, tambah Bencana & Wilayah di `/dashboard/shelters` | Data tersimpan dan tampil pada daftar | Belum diuji manual |
| 5 | `FR-POS-02` | Pada `posko-ringkas`, akses data posko lain melalui API | Ditolak `409 SHELTER_SCOPE_VIOLATION`; UI hanya menampilkan posko utama; `/api/disasters` hanya memuat posko utama | Terverifikasi pada live (31 Desember 2026) |
| 6 | `FR-POS-03` | Pada `posko-terpadu`, tambah posko kedua dan pindah posko aktif | Posko baru tersimpan dan dapat dikelola | Belum diuji manual |
| 7 | `FR-REF-01` | Login sebagai Relawan, tambah dan cari pengungsi | Data pengungsi tersimpan dan hasil pencarian sesuai | Belum diuji manual |
| 8 | `FR-REF-02` | Pada `posko-terpadu`, tambah Kebutuhan Bantuan lalu tambah stok barang terkait | Status pemenuhan naik menjadi `TERPENUHI_SEBAGIAN`/`TERPENUHI` | Belum diuji manual |
| 9 | `FR-REF-03` | Pada `posko-terpadu`, tandai pengungsi `LANSIA` dan gunakan filter rentan | Pengungsi tampil pada filter prioritas rentan | Belum diuji manual |
| 10 | `FR-DON-01` | Catat Donasi Barang kondisi `LAYAK`; catat donasi `PERLU_SORTIR` lalu verifikasi menjadi `LAYAK` | Stok bertambah saat `LAYAK` atau saat verifikasi; status `LAYAK` final | Belum diuji manual |
| 11 | `FR-DON-02` | Pada `posko-terpadu`, catat Donasi Uang lalu buat Pengadaan | Saldo tersedia bertambah; pengadaan dibatasi saldo | Belum diuji manual |
| 12 | `FR-DON-03` | Login `cp@poskolog.id` pada `posko-terpadu` dan pada `posko-ringkas` | Berhasil pada `posko-terpadu`; ditolak `403` pada `posko-ringkas` | Terverifikasi pada live (31 Desember 2026); daftar pengguna P1 tidak menampilkan akun CP |
| 13 | `FR-LOG-01` | Tambah katalog barang dan periksa stok per posko | Katalog dan stok tampil sesuai | Belum diuji manual |
| 14 | `FR-LOG-02` | Pada `posko-terpadu`, catat stok dengan tanggal kedaluwarsa ≤ 14 hari dan yang sudah lewat | Status `MENDEKATI`/`KEDALUWARSA` dan peringatan tampil | Belum diuji manual |
| 15 | `FR-PRO-01` | Buat Pengadaan dengan biaya melebihi saldo Donasi Uang | Ditolak `409 INSUFFICIENT_DONATION_BALANCE` | Belum diuji manual |
| 16 | `FR-PRO-02` | Ubah status Pengadaan menjadi `DITERIMA`, lalu coba kembalikan | Stok bertambah; perubahan kembali ditolak `409 INVALID_STATUS_TRANSITION` | Belum diuji manual |
| 17 | `FR-DST-01` | Catat Distribusi melebihi stok tersedia; lalu catat distribusi valid | Distribusi berlebih ditolak `409 INSUFFICIENT_STOCK`; stok berkurang pada distribusi valid | Belum diuji manual |
| 18 | `FR-DST-02` | Pada `posko-terpadu`, ambil tanda tangan pada kanvas saat distribusi | Tanda tangan tersimpan dan tampil pada riwayat distribusi | Belum diuji manual |
| 19 | `FR-REP-01` | Buka `/dashboard` | Kartu ringkasan, grafik, dan riwayat distribusi tampil | Belum diuji manual |
| 20 | `FR-REP-02` | Pada `posko-terpadu`, login Panitia, unduh CSV dengan rentang tanggal | Berkas CSV terunduh berisi bagian distribusi, donasi, stok, dan kebutuhan | Belum diuji manual |
| 21 | `FR-PUB-01` | Pada `posko-terpadu`, buka `/` dan `/portal`, ajukan donasi publik, konfirmasi, lalu verifikasi petugas | Pengajuan tercatat `MENUNGGU_DONOR` → `MENUNGGU_PETUGAS` → `TERVERIFIKASI`; data sensitif tidak tampil | Belum diuji manual |
| 22 | `FR-USR-01` | Login Panitia, tambah petugas dan ubah peran | Akun tersimpan dan dapat login sesuai peran | Belum diuji manual |
| 23 | `FR-USR-02` | Akses endpoint Panitia menggunakan sesi Relawan | Ditolak `403 FORBIDDEN`; akses tanpa sesi `401 UNAUTHORIZED` | Belum diuji manual |

## 3. Verifikasi Setelah Deployment

- [ ] Produk P1 (`posko-ringkas`) dapat diakses di https://poskolog-ringkas.vercel.app/ dan P2 (`posko-terpadu`) di https://posko-terpadu.vercel.app/.
- [ ] `GET /api/config` pada P1 mengembalikan `id: "posko-ringkas"`; pada P2 `id: "posko-terpadu"`.
- [ ] Perbedaan fitur P1 dan P2 terlihat jelas (menu Pengadaan, Donasi Uang, Kebutuhan Bantuan, dan Portal Publik tidak muncul di P1; endpoint terkait membalas `404 FEATURE_DISABLED`).
- [ ] Akun demo setiap peran dapat digunakan sesuai catatan README (`cp@poskolog.id` ditolak `403` pada P1, berhasil pada P2).
- [ ] ID posko pada P1 dan P2 **berbeda** — bukti database terpisah. P1 hanya menampilkan 1 posko; P2 menampilkan 2 posko.
- [ ] `AUTH_SECRET` berbeda per proyek Vercel; token yang ditandatangani dengan secret fallback kode ditolak (`401 UNAUTHORIZED`).
- [ ] Tautan publik tercantum di README dan About repositori GitHub.

### Data Uji di Lingkungan Live

- [ ] Pengajuan donasi uji yang tersisa (mis. `PUB-MYBLSSIW-X8G`, `PUB-MYBMTY2H-TTI` pada P2) sudah ditolak/dibatalkan sehingga tidak berstatus `MENUNGGU_PETUGAS` saat penilaian.
- [ ] Seed P1 pada database terpisah hanya berisi 1 posko, 2 petugas (`panitia`, `relawan`), 2 pengungsi, 0 donasi uang, 0 kebutuhan bantuan, 0 pemasok.

## 4. Catatan Pelaksana

- Tanggal pengujian: ____________________
- Pelaksana (QA): **Akmal Nursalim (10223102)**
- Temuan/hambatan: __________________________________________________
