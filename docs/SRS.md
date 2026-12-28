# SRS: Lini Produk Pengelolaan Donasi dan Logistik Posko Bencana (PoskoLog)

**Tanggal:** 17 Desember 2026  
**Revisi Terakhir:** 29 Desember 2026  
**Disusun Oleh:**  
- `10223035` — Egi Julian (Frontend & UI/UX Engineer)  
- `10223087` — Ahmad Fawazi (Backend & Database Engineer)  
- `10223102` — Akmal Nursalim (System Analyst, SRS & QA)  

---

## 1. Pendahuluan

**PoskoLog** adalah lini produk perangkat lunak (*software product line*, SPL) berbasis web untuk pengelolaan donasi dan logistik bantuan pada posko pengungsian bencana di fase tanggap darurat—mulai dari posko darurat skala kecil hingga posko utama terpadu multi-lokasi dan posko lembaga kemanusiaan (NGO). Satu basis kode menghasilkan beberapa varian produk dengan mengaktifkan atau menonaktifkan fitur melalui file konfigurasi produk. Dokumen Spesifikasi Kebutuhan Perangkat Lunak (SRS) ini menjadi acuan utama bagi seluruh tim dalam merancang arsitektur, membangun basis kode tunggal, menguji setiap konfigurasi produk, serta melakukan *deployment* ke layanan *cloud*.

### 1.1 Tujuan

Dokumen ini menetapkan kebutuhan fungsional dan non-fungsional **PoskoLog**, memetakan bagian inti (*core*) yang selalu hadir di setiap produk serta bagian variabel yang dapat dikonfigurasi. Pembaca dokumen ini adalah anggota tim pengembang (Frontend, Backend, QA/Analis) dan dosen pengampu mata kuliah sebagai *product owner*.

### 1.2 Ruang Lingkup

**Termasuk dalam cakupan sistem:**
- Pengelolaan data kejadian bencana, wilayah terdampak, dan posko pengungsian (mode posko tunggal atau multi-posko).
- Pendataan pengungsi dan pengorganisasian petugas posko (`Panitia`, `Relawan`, serta `ContactPerson` secara opsional).
- Pencatatan penerimaan `DonasiBarang` dari donatur yang langsung masuk ke `Stok` posko, serta pengelolaan `BarangLogistik` dan penyaluran `Distribusi` ke pengungsi.
- Fitur variabel yang dikendalikan oleh konfigurasi produk: `DonasiUang`, peran `ContactPerson`, `KebutuhanBantuan`, `Pengadaan` ke `Pemasok`, pemantauan tanggal kedaluwarsa stok, prioritas kelompok rentan, tanda tangan/paraf digital saat distribusi, portal transparansi publik, ekspor CSV, serta pilihan bahasa antarmuka.
- Validasi konfigurasi produk terhadap model variabilitas (Bagian 4) saat aplikasi dijalankan.

**Tidak termasuk dalam cakupan sistem:**
- Integrasi *payment gateway* otomatis atau perbankan daring; `DonasiUang` dan transaksi `Pengadaan` dicatat manual setelah diverifikasi oleh `Panitia`.
- Akuntansi keuangan lengkap (jurnal umum, neraca, atau penggajian).
- Manajemen fase pra-bencana (mitigasi/kesiapsiagaan) dan fase pasca-bencana (rehabilitasi dan rekonstruksi).
- Pelacakan GPS kurir pengiriman secara *real-time*.

### 1.3 Definisi

| Istilah | Arti |
| :--- | :--- |
| **SPL** | *Software Product Line*: keluarga produk perangkat lunak yang dibangun dari aset inti bersama dan variasi fitur yang dikelola secara sistematis. |
| **Fitur** | Karakteristik atau kapabilitas yang terlihat oleh pengguna dan dapat dipilih atau tidak dipilih dalam sebuah produk. |
| **Model Fitur** | Pohon fitur dengan relasi wajib, opsional, OR, dan XOR (alternatif), disertai batasan lintas-pohon (*cross-tree constraints*). |
| **Konfigurasi Produk** | Kombinasi fitur yang valid (memenuhi seluruh aturan pohon dan batasan lintas-pohon) yang mendefinisikan satu varian produk. |
| **Posko** | Lokasi fisik penampungan sementara sekaligus pusat koordinasi penerimaan donasi, penyimpanan stok, dan distribusi bantuan. |
| **Kelompok Rentan** | Pengungsi dengan kebutuhan prioritas tinggi (balita, lansia, ibu hamil/menyusui, penyandang disabilitas, dan penderita sakit kronis). |
| **Panitia** | Petugas pengelola inti posko yang berwenang mengatur operasional posko, mencatat donasi, dan melakukan pengadaan logistik. |
| **ContactPerson** | Petugas narahubung resmi posko yang berkomunikasi langsung dengan donatur untuk memfasilitasi penyerahan bantuan. |
| **Relawan** | Petugas pelaksana lapangan yang menyalurkan stok bantuan secara langsung kepada pengungsi. |

### 1.4 Konvensi

- **ID Kebutuhan:** Menggunakan format `FR-<AREA>-<NOMOR>` untuk kebutuhan fungsional dan `NFR-<NOMOR>` untuk kebutuhan non-fungsional.
- **Fitur Pemilik:** Setiap kebutuhan fungsional mencantumkan fitur pemiliknya. Label **Inti** berarti kebutuhan tersebut wajib ada di seluruh varian produk.
- **Prioritas MoSCoW:** `Must` (wajib ada), `Should` (sebaiknya ada), dan `Could` (boleh ada/opsional tambahan).
- **Status Implementasi:** Seluruh kebutuhan **Inti** dan seluruh fitur variabel telah diimplementasikan pada kode sumber (basis data, REST API, dan antarmuka) serta diverifikasi dengan pengujian otomatis Vitest. Kebutuhan yang baru terpenuhi sebagian atau belum dapat diverifikasi secara penuh ditandai secara eksplisit pada Bagian 5 dan 6.

**Catatan Status Implementasi dan Verifikasi (per 29 Desember 2026):**
- `FR-CFG-03` (Bahasa Antarmuka) berstatus **Sebagian**: kamus bahasa Indonesia/Inggris telah diterapkan pada navigasi dan label umum kerangka aplikasi, sedangkan konten halaman dashboard masih menggunakan Bahasa Indonesia.
- `NFR-09` (Deployment dua produk live) belum diverifikasi karena dua konfigurasi produk belum di-*deploy* ke layanan *cloud*; tautan publik akan dicantumkan pada `README.md` dan bagian About repositori setelah deployment dilakukan.
- `NFR-01` (Kinerja) belum diukur secara formal pada lingkungan *live*; pengukuran akan dilakukan setelah deployment.
- `NFR-08` (Pengujian otomatis) telah mencakup validator konfigurasi SPL, *feature guard*, pembatasan cakupan posko tunggal, kamus bahasa, pemantauan kedaluwarsa, saldo donasi uang, dan sinkronisasi status kebutuhan bantuan. Pengujian alur API end-to-end belum seluruhnya tercakup dan akan dilengkapi setelah lingkungan *live* tersedia.

---

## 2. Deskripsi Umum

Setiap produk **PoskoLog** adalah aplikasi web modern responsif yang dapat diakses melalui peramban laptop, tablet, maupun ponsel. Aplikasi berjalan di layanan *cloud* menggunakan satu basis kode yang membaca file konfigurasi produk (`PRODUCT_CONFIG`) untuk menentukan fitur, rute halaman, dan endpoint API yang aktif.

### 2.1 Perspektif Produk

**PoskoLog** menggantikan pencatatan manual berbasis kertas/spreadsheet di posko pengungsian bencana agar pencatatan pengungsi, donasi masuk, ketersediaan stok, pengadaan, dan distribusi bantuan tercatat akurat, transparan, dan mudah diaudit. Sistem ini berdiri sendiri (*standalone*) dengan arsitektur *monolith* modern berbasis REST API JSON dan antarmuka web interaktif.

### 2.2 Kelompok Pengguna

| Pengguna | Peran di PoskoLog | Tersedia Di |
| :--- | :--- | :--- |
| **Panitia** | Mengelola data bencana, wilayah, posko, akun petugas, master barang, mencatat donasi, mengelola stok, melakukan pengadaan, dan melihat laporan. | Semua produk |
| **Relawan** | Mendata pengungsi, memantau stok tersedia, dan mengeksekusi pencatatan distribusi bantuan kepada pengungsi. | Semua produk |
| **ContactPerson** | Mengelola komunikasi donatur, mencatat janji/penerimaan donasi dari donatur, dan memantau daftar kebutuhan bantuan. | Produk dengan fitur `Narahubung (ContactPerson)` |
| **Masyarakat / Donatur (Publik)** | Melihat ringkasan kebutuhan mendesak posko dan laporan transparansi donasi/distribusi tanpa perlu login. | Produk dengan fitur `Portal Transparansi Publik` |

Satu akun `Petugas` dapat memegang satu atau lebih peran (`PANITIA`, `CONTACT_PERSON`, `RELAWAN`) sesuai kebutuhan skala posko.

### 2.3 Lingkungan Operasi

- **Klien:** Peramban modern versi terbaru (Chrome, Edge, Firefox, Safari) pada perangkat mobile (lebar ≥ 360 px) maupun desktop (lebar ≥ 1280 px).
- **Server:** Layanan *cloud* Node.js 20 LTS (Next.js App Router & Route Handlers) dengan basis data PostgreSQL 15 terkelola (*managed PostgreSQL*) dan akses HTTPS.
- **Jaringan:** Membutuhkan koneksi internet untuk sinkronisasi data ke *cloud* dan mendukung penanganan error jaringan yang informatif.

### 2.4 Batasan

- Antarmuka mendukung Bahasa Indonesia (bawaan) dan Bahasa Inggris sesuai konfigurasi produk.
- Nilai nominal uang (`DonasiUang` dan `Pengadaan`) disimpan dalam bilangan bulat Rupiah (IDR) tanpa desimal untuk menghindari galat pembulatan *floating-point*.
- Konfigurasi produk wajib lolos validasi model fitur (Bagian 4.2) saat aplikasi dijalankan; jika tidak valid, aplikasi menolak berjalan dan menampilkan pesan pelanggaran aturan.
- Desain sistem menjaga kesederhanaan arsitektur agar dapat diselesaikan, diuji, dan di-*deploy* secara penuh oleh tim pengembang mahasiswa.

### 2.5 Asumsi dan Ketergantungan

- Panitia memverifikasi bukti transfer/penyerahan `DonasiUang` dan nota `Pengadaan` secara manual sebelum mencatatnya ke dalam sistem.
- Setiap petugas memiliki akun login masing-masing menggunakan email dan kata sandi; masyarakat umum (pada Portal Transparansi) tidak memerlukan login.
- Skala operasional per instalasi posko diasumsikan menangani hingga ribuan data pengungsi dan ratusan transaksi harian selama masa tanggap darurat.

---

## 3. Model Domain

Model domain **PoskoLog** diturunkan langsung dari **18 kelas** pada hasil Pemodelan Domain Tugas 1 (*Pengelolaan Donasi dan Logistik Bantuan di Posko Pengungsian Bencana*), dengan beberapa penyempurnaan agar siap diimplementasikan ke dalam perangkat lunak berbasis SPL.

### Catatan Perubahan Utama dari Model Domain Tugas 1

1. **Penambahan Atribut Autentikasi & Multi-Peran pada `Petugas`:**  
   Pada Tugas 1, `Petugas` hanya memiliki atribut identitas fisik (`namaLengkap`, `nomorTelepon`, dll.) dan dipisah secara kaku menjadi tiga subkelas (`Panitia`, `ContactPerson`, `Relawan`). Di Tugas 2, `Petugas` dilengkapi atribut `email`, `passwordHash`, `roles[]`, dan `aktif` agar mendukung login serta satu petugas dapat memegang lebih dari satu peran.
2. **Pengelolaan Saldo Dana untuk `DonasiUang` dan `Pengadaan`:**  
   Pada Tugas 1, hubungan `DonasiUang` dan `Pengadaan` bersifat *many-to-many* tanpa mekanisme kontrol saldo. Di Tugas 2, ditambahkan atribut `jumlahTerpakai` (atau perhitungan saldo dana tersedia di posko) serta tabel penghubung eksplisit agar total biaya `Pengadaan` tidak melebihi dana `DonasiUang` yang tersedia.
3. **Kunci Unik Agregasi `Stok` per Posko dan Barang:**  
   Diperjelas bahwa satu baris `Stok` merepresentasikan persediaan unik untuk kombinasi `(posko, barangLogistik)` sehingga penambahan dari `DonasiBarang` dan `Pengadaan` serta pengurangan dari `Distribusi` selalu konsisten dan atomik.
4. **Fleksibilitas Pencatatan `Distribusi`:**  
   Pada Tugas 1, setiap `Distribusi` mewajibkan keterlibatan `Panitia` dan `Relawan` sekaligus. Di Tugas 2, pencatatan `Distribusi` cukup merujuk pada satu `Petugas` penyalur (umumnya `Relawan` atau `Panitia`) agar tetap praktis di posko skala kecil maupun besar.
5. **Penandaan Kelas Inti vs Kelas Fitur Variabel:**  
   Kelas-kelas dari Tugas 1 diklasifikasikan menjadi kelas **Inti** (selalu aktif di semua produk) dan kelas **Variabel** (hanya aktif jika fitur terkait dipilih pada konfigurasi produk).

### Diagram Kelas UML (Domain Model Diperbarui)

```mermaid
classDiagram
    class Bencana {
        +String namaKejadian
        +String jenisBencana
        +Date tanggalMulai
        +String tingkatKeparahan
    }
    class Wilayah {
        +String namaWilayah
        +String kecamatan
        +String kabupatenKota
        +String provinsi
        +String kondisiAksesJalan
    }
    class Posko {
        +String namaPosko
        +String alamatLokasi
        +Date tanggalDidirikan
        +Int kapasitasTampung
        +StatusPosko statusOperasional
    }
    class Pengungsi {
        +String namaLengkap
        +String nomorIdentitas
        +Int usia
        +String jenisKelamin
        +KelompokRentan kelompokRentan
        +String kondisiKesehatan
    }
    class Petugas {
        +String namaLengkap
        +String email
        +String passwordHash
        +String nomorTelepon
        +String asalKomunitasAtauInstansi
        +String jadwalShift
        +RolePetugas[] roles
        +Boolean aktif
    }
    class Panitia {
        +String jabatanKepanitiaan
        +String wewenangPengadaan
    }
    class ContactPerson {
        +String saluranKomunikasi
        +String jamSiaga
        +String areaLayananDonatur
    }
    class Relawan {
        +String areaTugasLapangan
        +String keahlianKhusus
    }
    class Donatur {
        +String namaDonatur
        +JenisDonatur jenisDonatur
        +String nomorKontak
        +String alamatAsal
    }
    class Donasi {
        +Date tanggalTerima
        +String nomorTandaTerima
        +String catatanPenerimaan
        +JenisDonasi jenisDonasi
    }
    class DonasiBarang {
        +Int jumlahBarang
        +String satuan
        +KondisiBarang kondisiKelayakan
    }
    class DonasiUang {
        +Int nominalUang
        +String mataUang
        +String caraPenyerahan
        +String peruntukanDana
    }
    class BarangLogistik {
        +String namaBarang
        +String kategoriBarang
        +String satuanDasar
        +Boolean apakahMudahKedaluwarsa
    }
    class Stok {
        +Int jumlahTersedia
        +String lokasiPenyimpanan
        +Date tanggalKedaluwarsaTerdekat
        +Date tanggalPemeriksaanTerakhir
    }
    class KebutuhanBantuan {
        +Date tanggalIdentifikasi
        +Int jumlahDibutuhkan
        +TingkatPrioritas tingkatPrioritas
        +StatusPemenuhan statusPemenuhan
    }
    class Pemasok {
        +String namaPemasok
        +String jenisUsaha
        +String alamatToko
        +String nomorKontak
    }
    class Pengadaan {
        +Date tanggalPengadaan
        +Int jumlahDibeli
        +Int totalBiaya
        +String nomorNotaPembelian
        +StatusPengiriman statusPengirimanBarang
    }
    class Distribusi {
        +DateTime tanggalWaktuDistribusi
        +Int jumlahDisalurkan
        +String keteranganPenyaluran
        +String tandaTanganAtauParafPenerima
    }

    Bencana "*" -- "*" Wilayah : berdampak pada
    Bencana "1" -- "*" Posko : menangani
    Wilayah "1" -- "*" Posko : berlokasi di
    Posko "1" o-- "*" Pengungsi : menampung
    Posko "1" o-- "*" Petugas : menugaskan
    Petugas <|-- Panitia
    Petugas <|-- ContactPerson
    Petugas <|-- Relawan
    Posko "1" *-- "*" Stok : mengelola
    Posko "1" *-- "*" KebutuhanBantuan : mengidentifikasi
    BarangLogistik "1" -- "*" Stok : tercatat di
    BarangLogistik "1" -- "*" KebutuhanBantuan : jenis dibutuhkan
    Donatur "1" -- "*" Donasi : menyerahkan
    Petugas "1" -- "*" Donasi : mencatat
    Donasi <|-- DonasiBarang
    Donasi <|-- DonasiUang
    DonasiBarang "*" -- "1" Stok : menambah
    DonasiUang "*" -- "*" Pengadaan : membiayai
    Pemasok "1" -- "*" Pengadaan : menyuplai
    BarangLogistik "1" -- "*" Pengadaan : dibeli dalam
    KebutuhanBantuan "1" -- "*" Pengadaan : memenuhi
    Pengadaan "*" -- "1" Stok : menambah
    Stok "1" -- "*" Distribusi : mengurangi
    Pengungsi "1" -- "*" Distribusi : menerima
    Petugas "1" -- "*" Distribusi : menyalurkan
```

### 3.1 Kelas

| Kelas | Fitur Pemilik | Deskripsi |
| :--- | :--- | :--- |
| `Bencana` | Inti | Peristiwa alam atau non-alam pemicu pengungsian dan kebutuhan logistik. |
| `Wilayah` | Inti | Area geografis terdampak bencana dan kondisi akses pengiriman bantuan. |
| `Posko` | Inti | Titik sentral penampungan sementara, penerimaan donasi, penyimpanan stok, dan distribusi. |
| `Pengungsi` | Inti | Warga terdampak yang tinggal sementara di posko dan menerima bantuan. |
| `Petugas` | Inti | Induk sumber daya manusia operasional posko (memiliki akun login dan daftar peran). |
| `Panitia` | Inti | Peran pengelola inti posko (administrasi, donasi, pengadaan). |
| `Relawan` | Inti | Peran tenaga lapangan yang menyalurkan bantuan langsung ke pengungsi. |
| `ContactPerson` | Narahubung (ContactPerson) | Peran penghubung komunikasi resmi posko dengan pihak donatur. |
| `Donatur` | Inti | Pihak eksternal (individu, komunitas, atau lembaga) penyumbang bantuan. |
| `Donasi` | Inti | Induk peristiwa penyerahan bantuan beserta tanda terima. |
| `DonasiBarang` | Inti | Bantuan fisik yang langsung diperiksa kelayakannya dan masuk ke `Stok`. |
| `DonasiUang` | Donasi Uang | Bantuan dana untuk membiayai `Pengadaan` barang logistik. |
| `BarangLogistik` | Inti | Katalog baku jenis barang bantuan (pangan, obat, pakaian, dll.). |
| `Stok` | Inti | Persediaan satu `BarangLogistik` di satu `Posko`. |
| `KebutuhanBantuan` | Identifikasi Kebutuhan | Daftar jenis, jumlah, dan tingkat prioritas barang yang dibutuhkan posko. |
| `Pemasok` | Pengadaan ke Pemasok | Penjual/toko/apotek tempat panitia membeli barang logistik. |
| `Pengadaan` | Pengadaan ke Pemasok | Transaksi pembelian barang dari `Pemasok` menggunakan dana `DonasiUang`. |
| `Distribusi` | Inti | Catatan penyaluran barang dari `Stok` kepada `Pengungsi`. |

### 3.2 Enumerasi

| Enumerasi | Nilai |
| :--- | :--- |
| `RolePetugas` | `PANITIA`, `CONTACT_PERSON`, `RELAWAN` |
| `StatusPosko` | `AKTIF`, `PENUH`, `TUTUP` |
| `KelompokRentan` | `TIDAK_ADA`, `BALITA`, `LANSIA`, `IBU_HAMIL`, `DISABILITAS`, `SAKIT_KRONIS` |
| `JenisDonatur` | `INDIVIDU`, `KOMUNITAS`, `LEMBAGA_USAHA`, `PEMERINTAH` |
| `JenisDonasi` | `BARANG`, `UANG` |
| `KondisiBarang` | `LAYAK`, `PERLU_SORTIR`, `RUSAK` |
| `TingkatPrioritas` | `KRITIS`, `TINGGI`, `SEDANG`, `RENDAH` |
| `StatusPemenuhan` | `BELUM_TERPENUHI`, `TERPENUHI_SEBAGIAN`, `TERPENUHI` |
| `StatusPengiriman` | `DIPESAN`, `DALAM_PENGIRIMAN`, `DITERIMA` |

### 3.3 Aturan Bisnis

1. Setiap penambahan `DonasiBarang` dengan kondisi `LAYAK` otomatis menambah `Stok.jumlahTersedia` pada `(posko, barangLogistik)` terkait. Donasi yang tercatat `PERLU_SORTIR` (mis. pengajuan donasi publik) baru masuk stok setelah diverifikasi menjadi `LAYAK`; status `LAYAK` bersifat final.
2. Setiap `Pengadaan` yang berstatus `DITERIMA` otomatis menambah `Stok.jumlahTersedia` pada `(posko, barangLogistik)` terkait. Status `DITERIMA` bersifat final dan tidak dapat dikembalikan ke `DIPESAN`/`DALAM_PENGIRIMAN` (mencegah penambahan stok ganda).
3. Total `Pengadaan.totalBiaya` tidak boleh melebihi total saldo `DonasiUang` yang tersedia di posko terkait (total `DonasiUang` dikurangi total `Pengadaan` sebelumnya). Pengadaan wajib mengacu pada satu `KebutuhanBantuan` yang posko dan jenis barangnya sesuai dengan pengadaan.
4. Setiap `Distribusi` harus memvalidasi bahwa `jumlahDisalurkan <= Stok.jumlahTersedia`; stok tidak pernah boleh bernilai negatif. Pengungsi penerima harus terdaftar di posko yang sama dengan asal `Stok`.
5. Jika fitur `Identifikasi Kebutuhan` aktif, penambahan stok (donasi `LAYAK`, verifikasi donasi, atau pengadaan `DITERIMA`) otomatis menaikkan `KebutuhanBantuan.statusPemenuhan` untuk `(posko, barang)` terkait menjadi `TERPENUHI_SEBAGIAN` atau `TERPENUHI` berdasarkan perbandingan `Stok.jumlahTersedia` dengan `KebutuhanBantuan.jumlahDibutuhkan`. Status hanya dinaikkan, tidak diturunkan otomatis.
6. Pada mode `Posko Tunggal` (`shelterScale = SINGLE`), seluruh data operasional dan laporan dibatasi pada posko utama (posko yang pertama didirikan); permintaan yang menyasar posko lain ditolak dengan `409 SHELTER_SCOPE_VIOLATION`.

---

## 4. Model Variabilitas

Model variabilitas **PoskoLog** memiliki **18 fitur** (melebihi batas minimal 10 fitur) di bawah akar `PoskoLog`, mencakup fitur wajib (*mandatory*), fitur opsional (*optional*), **1 grup OR** (`Verifikasi Distribusi`), **2 grup XOR** (`Skala Operasi` dan `Bahasa`), serta **4 batasan lintas-pohon** (*cross-tree constraints*).

```mermaid
flowchart TD
    Root["PoskoLog (Root)"]
    
    Root -->|Wajib| Inti["Operasional Inti Posko<br/>(Bencana, Wilayah, Pengungsi, Stok Dasar)"]
    Root -->|Wajib| Donasi["Penerimaan Donasi"]
    Root -->|Wajib| Logistik["Pengelolaan Logistik"]
    Root -->|Wajib| Distribusi["Distribusi Bantuan"]
    Root -->|Wajib| Pelaporan["Pelaporan"]
    Root -->|XOR: Tepat 1| Skala["Skala Operasi Posko"]
    Root -->|XOR: Tepat 1| Bahasa["Bahasa Antarmuka"]
    Root -.->|Opsional| Portal["Portal Transparansi Publik"]

    Donasi -->|Wajib| DonasiBrg["Donasi Barang"]
    Donasi -.->|Opsional| DonasiUang["Donasi Uang"]
    Donasi -.->|Opsional| CP["Narahubung (ContactPerson)"]

    Logistik -->|Wajib| StokDasar["Stok Dasar"]
    Logistik -.->|Opsional| Kedaluwarsa["Pemantauan Kedaluwarsa"]
    Logistik -.->|Opsional| Kebutuhan["Identifikasi Kebutuhan Bantuan"]
    Logistik -.->|Opsional| Pengadaan["Pengadaan ke Pemasok"]

    Distribusi -->|OR: Min 1| Verif["Mode Verifikasi Distribusi"]
    Verif -->|OR| Catat["Catat Penerima & Jumlah"]
    Verif -->|OR| TTD["Tanda Tangan / Paraf Digital"]
    Distribusi -.->|Opsional| Rentan["Prioritas Kelompok Rentan"]

    Pelaporan -->|Wajib| Ringkasan["Ringkasan Logistik Posko"]
    Pelaporan -.->|Opsional| EksporCSV["Ekspor Laporan CSV"]

    Skala -->|XOR| Tunggal["Posko Tunggal"]
    Skala -->|XOR| Multi["Multi-Posko per Bencana"]

    Bahasa -->|XOR| ID["Bahasa Indonesia"]
    Bahasa -->|XOR| EN["Bahasa Inggris"]
```

### 4.1 Cara Membaca Model

- **Garis penuh (Wajib):** Fitur selalu hadir pada setiap konfigurasi produk yang valid.
- **Garis putus-putus (Opsional):** Fitur dapat dinyalakan (`true`) atau dimatikan (`false`) per konfigurasi produk.
- **Grup OR (`Mode Verifikasi Distribusi`):** Produk harus memilih minimal satu dari `Catat Penerima & Jumlah` atau `Tanda Tangan / Paraf Digital`, dan boleh memilih keduanya.
- **Grup XOR (`Skala Operasi Posko` dan `Bahasa Antarmuka`):** Produk harus memilih tepat satu opsi dari masing-masing grup.

### 4.2 Batasan Lintas-Pohon (*Cross-Tree Constraints*)

Validator konfigurasi (`FR-CFG-01`) memeriksa empat aturan logika berikut saat aplikasi dinyalakan:

| ID | Aturan | Formula Logika | Alasan Domain |
| :--- | :--- | :--- | :--- |
| **C1** | Pengadaan ke Pemasok membutuhkan Donasi Uang | `Pengadaan → DonasiUang` | Sumber dana pengadaan logistik berasal khusus dari donasi uang yang diterima posko. |
| **C2** | Pengadaan ke Pemasok membutuhkan Identifikasi Kebutuhan Bantuan | `Pengadaan → KebutuhanBantuan` | Panitia membeli barang dari pemasok berdasarkan daftar kebutuhan bantuan yang masih kurang. |
| **C3** | Prioritas Kelompok Rentan membutuhkan Identifikasi Kebutuhan Bantuan | `PrioritasRentan → KebutuhanBantuan` | Penyaluran prioritas bagi balita/lansia/disabilitas mengacu pada pemetaan kebutuhan kelompok rentan. |
| **C4** | Posko Tunggal tidak boleh bersama Narahubung (ContactPerson) | `¬(PoskoTunggal ∧ ContactPerson)` | Pada posko kecil tunggal, komunikasi dan penerimaan donasi langsung ditangani oleh Panitia tanpa peran ContactPerson terpisah. |

### 4.3 Contoh Konfigurasi Produk

Tiga konfigurasi produk didefinisikan untuk menguji keseluruhan ruang variasi model fitur dan memenuhi batasan C1–C4:

| Fitur | P1: Posko Ringkas *(Live #1)* | P2: Posko Terpadu *(Live #2)* | P3: Posko NGO |
| :--- | :--- | :--- | :--- |
| **Operasional Inti Posko** | Ya | Ya | Ya |
| **Donasi Barang** | Ya | Ya | Ya |
| **Donasi Uang** | – | Ya | Ya |
| **Narahubung (ContactPerson)** | – | Ya | – |
| **Stok Dasar** | Ya | Ya | Ya |
| **Pemantauan Kedaluwarsa** | – | Ya | Ya |
| **Identifikasi Kebutuhan Bantuan** | – | Ya | Ya |
| **Pengadaan ke Pemasok** | – | Ya | Ya |
| **Catat Penerima & Jumlah** | Ya | Ya | Ya |
| **Tanda Tangan / Paraf Digital** | – | Ya | – |
| **Prioritas Kelompok Rentan** | – | Ya | Ya |
| **Ringkasan Logistik Posko** | Ya | Ya | Ya |
| **Ekspor Laporan CSV** | – | Ya | Ya |
| **Portal Transparansi Publik** | – | Ya | Ya |
| **Skala Operasi Posko (XOR)** | `Posko Tunggal` | `Multi-Posko` | `Posko Tunggal` |
| **Bahasa Antarmuka (XOR)** | `Bahasa Indonesia` | `Bahasa Indonesia` | `Bahasa Inggris` |

**Contoh Validasi Batasan:**  
Jika seseorang mencoba membuat konfigurasi turunan dari **P1 (Posko Ringkas)** lalu menyalakan `Pengadaan ke Pemasok` tanpa menyalakan `Donasi Uang` dan `Identifikasi Kebutuhan Bantuan`, maka validator konfigurasi (`FR-CFG-01`) akan menolak menjalankan aplikasi dengan pesan pelanggaran aturan **C1** dan **C2**.

---

## 5. Kebutuhan Fungsional

Daftar kebutuhan fungsional berikut menggunakan konvensi ID `FR-<AREA>-<NOMOR>` dan dipetakan ke fitur pemilik serta prioritas MoSCoW.

### 5.1 Bencana, Wilayah, dan Posko

| ID | Kebutuhan | Fitur Pemilik | Prioritas |
| :--- | :--- | :--- | :--- |
| `FR-POS-01` | Panitia dapat mengelola data kejadian `Bencana` dan `Wilayah` terdampak (tambah, ubah, lihat). | Inti | Must |
| `FR-POS-02` | Pada mode `Posko Tunggal`, sistem langsung menampilkan dan mengelola satu `Posko` aktif utama. | Posko Tunggal | Must |
| `FR-POS-03` | Pada mode `Multi-Posko`, Panitia dapat membuat, mengubah status (`AKTIF`, `PENUH`, `TUTUP`), dan memilih `Posko` aktif yang dikelola. | Multi-Posko | Must |

### 5.2 Pengungsi dan Kebutuhan Bantuan

| ID | Kebutuhan | Fitur Pemilik | Prioritas |
| :--- | :--- | :--- | :--- |
| `FR-REF-01` | Petugas (Panitia/Relawan) dapat mencatat, mengubah, mencari, dan melihat daftar `Pengungsi` per posko beserta data demografis dan `kelompokRentan`. | Inti | Must |
| `FR-REF-02` | Petugas dapat mencatat daftar `KebutuhanBantuan` (jenis `BarangLogistik`, jumlah dibutuhkan, tingkat prioritas, dan status pemenuhan) untuk suatu posko. | Identifikasi Kebutuhan | Must |
| `FR-REF-03` | Sistem menandai dan memfilter pengungsi kategori rentan (`BALITA`, `LANSIA`, `IBU_HAMIL`, `DISABILITAS`, `SAKIT_KRONIS`) sebagai prioritas penyaluran. | Prioritas Kelompok Rentan | Should |

### 5.3 Penerimaan Donasi

| ID | Kebutuhan | Fitur Pemilik | Prioritas |
| :--- | :--- | :--- | :--- |
| `FR-DON-01` | Petugas dapat mencatat data `Donatur` dan penerimaan `DonasiBarang` beserta nomor tanda terima, jumlah, satuan, dan kondisi kelayakan (`LAYAK` otomatis menambah `Stok`; donasi `PERLU_SORTIR` dapat diverifikasi menjadi `LAYAK` oleh Panitia/ContactPerson). | Inti | Must |
| `FR-DON-02` | Panitia (atau `ContactPerson` jika aktif) dapat mencatat penerimaan `DonasiUang` dengan nominal Rupiah bulat, cara penyerahan, dan peruntukan dana. | Donasi Uang | Must |
| `FR-DON-03` | `ContactPerson` dapat mengelola komunikasi donatur (saluran komunikasi, jam siaga, area layanan), tampil sebagai narahubung pada portal publik, dan mencatat penerimaan donasi yang difasilitasinya. Peran ini hanya dapat diberikan/ditampilkan bila fitur `Narahubung (ContactPerson)` aktif. | Narahubung (ContactPerson) | Should |

### 5.4 Logistik dan Pengadaan

| ID | Kebutuhan | Fitur Pemilik | Prioritas |
| :--- | :--- | :--- | :--- |
| `FR-LOG-01` | Panitia dapat mengelola katalog `BarangLogistik` (nama, kategori, satuan dasar, penanda mudah kedaluwarsa) dan memantau `Stok` tersedia per posko. | Inti | Must |
| `FR-LOG-02` | Sistem menampilkan indikator peringatan dan filter untuk `Stok` yang memiliki `tanggalKedaluwarsaTerdekat` dalam rentang ≤ 14 hari atau sudah kedaluwarsa. | Pemantauan Kedaluwarsa | Must |
| `FR-PRO-01` | Panitia dapat mengelola data `Pemasok` dan mencatat transaksi `Pengadaan` barang yang wajib mengacu pada `KebutuhanBantuan` yang sesuai dengan posko & jenis barang, serta dibiayai dari saldo `DonasiUang` yang tersedia. | Pengadaan ke Pemasok | Must |
| `FR-PRO-02` | Ketika status pengiriman `Pengadaan` diubah menjadi `DITERIMA`, sistem otomatis menambahkan `jumlahDibeli` ke `Stok` posko. Status `DITERIMA` bersifat final (tidak dapat dikembalikan). | Pengadaan ke Pemasok | Must |

### 5.5 Distribusi Bantuan

| ID | Kebutuhan | Fitur Pemilik | Prioritas |
| :--- | :--- | :--- | :--- |
| `FR-DST-01` | Relawan atau Panitia dapat mencatat `Distribusi` barang dari `Stok` posko ke `Pengungsi` tertentu; sistem memvalidasi stok mencukupi dan mengurangi `Stok.jumlahTersedia`. | Catat Penerima & Jumlah | Must |
| `FR-DST-02` | Saat mencatat `Distribusi`, petugas dapat mengambil tanda tangan/paraf digital penerima pada kanvas antarmuka dan menyimpannya sebagai bukti serah terima. | Tanda Tangan / Paraf Digital | Should |

### 5.6 Pelaporan dan Transparansi Publik

| ID | Kebutuhan | Fitur Pemilik | Prioritas |
| :--- | :--- | :--- | :--- |
| `FR-REP-01` | Petugas dapat melihat dashboard ringkasan logistik posko: total pengungsi, total stok per kategori, jumlah donasi masuk, dan riwayat distribusi terkini. | Inti | Must |
| `FR-REP-02` | Panitia dapat mengekspor data distribusi, donasi, stok, dan (bila fitur aktif) kebutuhan bantuan dalam rentang tanggal ke file CSV. | Ekspor Laporan CSV | Must |
| `FR-PUB-01` | Masyarakat/donatur dapat mengakses halaman publik tanpa login untuk melihat daftar kebutuhan mendesak posko, ringkasan transparansi donasi serta distribusi, narahubung donatur (bila fitur `ContactPerson` aktif), dan mengajukan donasi publik (barang/dana) yang dicatat sebagai komitmen untuk diverifikasi petugas. | Portal Transparansi Publik | Should |

### 5.7 Pengguna, Akses, dan Konfigurasi SPL

| ID | Kebutuhan | Fitur Pemilik | Prioritas |
| :--- | :--- | :--- | :--- |
| `FR-USR-01` | Panitia dapat membuat, mengubah peran (`PANITIA`, `CONTACT_PERSON`, `RELAWAN`), dan menonaktifkan akun `Petugas` menggunakan email dan kata sandi. | Inti | Must |
| `FR-USR-02` | Setiap halaman dan endpoint API hanya dapat diakses oleh peran yang berwenang. | Inti | Must |
| `FR-CFG-01` | Sistem membaca file konfigurasi produk saat startup dan memvalidasinya terhadap batasan C1–C4 serta aturan grup OR/XOR. Jika melanggar, sistem menolak berjalan dan menyebutkan batasan yang dilanggar. | Inti | Must |
| `FR-CFG-02` | Menu, komponen UI, dan endpoint API milik fitur yang tidak aktif disembunyikan dan endpoint terkait mengembalikan status `404` atau `403 Feature Disabled`. | Inti | Must |
| `FR-CFG-03` | Bahasa antarmuka (`id` atau `en`) mengikuti nilai `language` pada file konfigurasi produk. **Status implementasi: Sebagian** — diterapkan pada navigasi dan label umum; konten halaman dashboard masih Bahasa Indonesia. | Bahasa Antarmuka | Should |

### 5.8 Kriteria Penerimaan untuk Kebutuhan Utama (Gherkin)

```gherkin
# language: id
Fitur: Penerimaan donasi barang menambah stok (FR-DON-01)
  Skenario: Donasi barang layak otomatis menambah stok posko
    Dengan stok "Beras 5kg" di "Posko Utama" berjumlah 10
    Ketika Panitia mencatat DonasiBarang "Beras 5kg" sebanyak 15 dengan kondisi "LAYAK"
    Maka stok "Beras 5kg" di "Posko Utama" bertambah menjadi 25

# language: id
Fitur: Validasi saldo donasi uang saat pengadaan (FR-PRO-01)
  Skenario: Pengadaan ditolak jika biaya melebihi saldo donasi uang
    Dengan produk memiliki fitur "DonasiUang", "KebutuhanBantuan", dan "Pengadaan"
    Dan saldo DonasiUang di posko sebesar Rp2.000.000
    Ketika Panitia membuat Pengadaan dengan totalBiaya Rp2.500.000
    Maka sistem menolak dengan pesan "Saldo donasi uang tidak mencukupi"

# language: id
Fitur: Pengurangan stok saat distribusi (FR-DST-01)
  Skenario: Distribusi gagal jika jumlah melebihi stok tersedia
    Dengan stok "Selimut" berjumlah 4
    Ketika Relawan mencatat Distribusi "Selimut" sebanyak 6 kepada seorang Pengungsi
    Maka sistem menolak dengan pesan "Stok barang tidak mencukupi"

# language: id
Fitur: Validasi konfigurasi SPL tidak valid (FR-CFG-01)
  Skenario: Pengadaan aktif tanpa Donasi Uang melanggar batasan C1
    Dengan file konfigurasi menyalakan "procurement: true" tetapi "cashDonation: false"
    Ketika sistem melakukan validasi konfigurasi produk
    Maka sistem menolak berjalan dengan pesan pelanggaran "C1: Pengadaan membutuhkan Donasi Uang"
```

---

## 6. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Cara Verifikasi |
| :--- | :--- | :--- | :--- |
| `NFR-01` | Kinerja | Memuat halaman dashboard dan menyimpan transaksi donasi/distribusi membutuhkan waktu < 1 detik pada persentil ke-95 untuk data operasional harian. | Pengujian API & browser |
| `NFR-02` | Kegunaan | Antarmuka web responsif, bersih, dan berfungsi baik pada layar ponsel (≥ 360 px) maupun desktop (≥ 1280 px) tanpa gulir horizontal. | Inspeksi responsif browser |
| `NFR-03` | Kegunaan | Transisi halaman, modal, dan umpan balik aksi pengguna menggunakan animasi halus yang tidak menghambat alur kerja petugas. | Uji usability UI |
| `NFR-04` | Keamanan | Kata sandi petugas disimpan dalam bentuk hash (`bcryptjs`/`argon2`), sesi autentikasi menggunakan token/cookie terenkripsi, dan seluruh akses *live* melalui HTTPS. | Tinjauan kode & uji auth |
| `NFR-05` | Keamanan | Halaman Portal Transparansi Publik tidak menampilkan data pribadi sensitif pengungsi (seperti `nomorIdentitas` atau alamat detail donatur). | Uji endpoint `/api/public/*` |
| `NFR-06` | Integritas Data | Nilai nominal Rupiah disimpan sebagai integer; perubahan stok dari `DonasiBarang`, `Pengadaan`, dan `Distribusi` dieksekusi dalam transaksi database atomik. | Uji unit & integrasi Prisma |
| `NFR-07` | Kemudahan Pemeliharaan | Fitur variabel diisolasi lewat konfigurasi terpusat (`PRODUCT_CONFIG`) dan modul/guard terstruktur, bukan percabangan acak di setiap file. | Tinjauan kode |
| `NFR-08` | Kemudahan Pengujian | Validator konfigurasi SPL, *feature guard*, pembatasan cakupan posko tunggal, kamus bahasa, pemantauan kedaluwarsa, saldo donasi uang, dan sinkronisasi status kebutuhan bantuan diuji otomatis (Vitest) dengan keterlacakan ID SRS; pengujian alur API end-to-end dilengkapi setelah deployment. | Laporan hasil `npm test` |
| `NFR-09` | Deployment | Satu repositori GitHub dapat di-*deploy* menjadi minimal 2 produk *live* berbeda di layanan *cloud* hanya dengan mengganti konfigurasi produk. | Verifikasi 2 URL *live* |

---

## 7. Antarmuka Eksternal

### 7.1 Layar Aplikasi

| Layar | Pengguna | Fitur Pemilik | Isi Utama |
| :--- | :--- | :--- | :--- |
| **Login** | Semua Petugas | Inti | Form email & kata sandi, tombol demo akun per peran |
| **Dashboard Logistik** | Semua Petugas | Inti | Kartu ringkasan pengungsi, stok kritis/kedaluwarsa, grafik donasi & distribusi, riwayat distribusi terkini |
| **Bencana & Posko** | Panitia | Inti / Multi-Posko | Daftar bencana, wilayah terdampak, form tambah bencana, dan pengelola posko (tambah/ubah status & kapasitas) |
| **Data Pengungsi** | Panitia, Relawan | Inti | Tabel pengungsi, pencarian nama/NIK, filter kelompok rentan, form tambah/ubah |
| **Kebutuhan Bantuan** | Panitia, ContactPerson | Identifikasi Kebutuhan | Daftar kebutuhan posko per prioritas, form catat kebutuhan, dan pembaruan status pemenuhan |
| **Penerimaan Donasi** | Panitia, ContactPerson | Inti / Donasi Uang / CP | Tab Donasi Barang dan Donasi Uang, data donatur, tanda terima, verifikasi kelayakan donasi barang (`PERLU_SORTIR` → `LAYAK`) |
| **Stok & Katalog Barang** | Panitia, Relawan | Inti / Kedaluwarsa | Master `BarangLogistik`, jumlah stok tersedia, peringatan & filter stok kedaluwarsa/mendekati kedaluwarsa |
| **Pengadaan & Pemasok** | Panitia | Pengadaan ke Pemasok | Daftar pemasok (tambah pemasok), transaksi pembelian dari saldo donasi uang mengacu pada `KebutuhanBantuan`, update terima barang |
| **Distribusi Bantuan** | Panitia, Relawan | Inti / TTD Digital | Form penyaluran stok ke pengungsi (pengungsi difilter per posko stok & prioritas rentan), kanvas tanda tangan digital, riwayat |
| **Manajemen Petugas** | Panitia | Inti | Kelola akun petugas, peran, dan spesialisasi (termasuk narahubung), aktif/nonaktif, ekspor CSV rentang tanggal |
| **Portal Transparansi Publik** | Publik (Tanpa Login) | Portal Publik | Kebutuhan mendesak posko, ringkasan donasi/penyaluran teragregasi, narahubung donatur (bila aktif), dan form pengajuan donasi publik |

### 7.2 REST API

Seluruh endpoint di bawah `/api/*` (kecuali `/api/auth/login`, `/api/config`, dan `/api/public/*`) memerlukan sesi login petugas yang valid. Format error standar: `{ "error": "KODE_ERROR", "message": "Pesan deskriptif" }` dengan status HTTP `400`, `401`, `403`, `404`, `409`, `500` (konfigurasi produk tidak valid / galat internal), atau `503` (database tidak tersedia pada endpoint publik).

| Metode & Path | Kegunaan | Peran | Fitur Pemilik |
| :--- | :--- | :--- | :--- |
| `POST /api/auth/login` | Login petugas dan membuat sesi | Publik | Inti |
| `POST /api/auth/logout` | Keluar dari sesi aktif | Semua Petugas | Inti |
| `GET /api/auth/me` | Mengambil profil petugas yang sedang login | Semua Petugas | Inti |
| `GET /api/config` | Mengambil konfigurasi produk aktif & metadata fitur | Publik/Staf | Inti |
| `GET, POST, PATCH /api/disasters` | Melihat, menambah, atau memperbarui kejadian bencana & wilayah | Panitia (POST/PATCH), Semua (GET) | Inti |
| `GET, POST, PATCH /api/shelters` | Mengelola data posko aktif / multi-posko | Panitia (POST/PATCH), Semua (GET) | Inti / Multi-Posko |
| `GET, POST, PATCH /api/refugees` | Mengelola dan mencari data pengungsi (`?q=`, `?kelompokRentan=`, `?rentan=true`) | Panitia, Relawan | Inti |
| `GET, POST, PATCH /api/needs` | Mengelola daftar kebutuhan bantuan posko & status pemenuhan | Panitia, ContactPerson | Identifikasi Kebutuhan |
| `GET, POST /api/items` | Mengelola master `BarangLogistik` dan melihat `Stok` | Panitia (POST), Semua (GET) | Inti |
| `GET, POST, PATCH /api/donations` | Mencatat/melihat `DonasiBarang` dan `DonasiUang`, serta verifikasi kelayakan donasi barang | Panitia, ContactPerson | Inti / Donasi Uang |
| `GET, POST, PATCH /api/procurements` | Mengelola `Pemasok` dan `Pengadaan` barang | Panitia | Pengadaan ke Pemasok |
| `GET, POST /api/distributions` | Mencatat dan melihat `Distribusi` ke pengungsi | Panitia, Relawan | Inti / TTD Digital |
| `GET /api/reports/summary` | Mengambil metrik dashboard logistik & riwayat distribusi terkini | Semua Petugas | Inti |
| `GET /api/reports/export.csv` | Mengunduh laporan CSV (distribusi, donasi, stok, kebutuhan) dengan rentang tanggal `from`/`to` | Panitia | Ekspor Laporan CSV |
| `GET, POST, PATCH /api/users` | Mengelola akun, peran, dan spesialisasi petugas | Panitia | Inti |
| `GET /api/public/overview` | Mengambil ringkasan kebutuhan, transparansi, katalog, dan narahubung publik | Publik | Portal Transparansi |
| `POST /api/public/donate` | Mengirim pengajuan donasi publik (barang/dana) | Publik | Portal Transparansi |

---

## 8. Matriks Keterlacakan

Pemetaan rinci setiap ID kebutuhan ke berkas implementasi dan pengujian otomatis tersedia pada [`docs/keterlacakan.md`](keterlacakan.md).

| Fitur | Jenis | ID Kebutuhan | Kelas Domain | Endpoint API |
| :--- | :--- | :--- | :--- | :--- |
| Operasional Inti (Posko, Pengungsi, Stok, Konfigurasi, Akun) | Wajib | `FR-POS-01`, `FR-REF-01`, `FR-LOG-01`, `FR-REP-01`, `FR-USR-01..02`, `FR-CFG-01..02` | `Bencana`, `Wilayah`, `Posko`, `Pengungsi`, `Petugas`, `BarangLogistik`, `Stok` | `/api/auth/*`, `/api/config`, `/api/disasters`, `/api/shelters`, `/api/refugees`, `/api/items`, `/api/reports/summary`, `/api/users` |
| Donasi Barang | Wajib | `FR-DON-01` | `Donatur`, `Donasi`, `DonasiBarang` | `/api/donations` |
| Catat Penerima & Jumlah | OR | `FR-DST-01` | `Distribusi` | `/api/distributions` |
| Posko Tunggal / Multi-Posko | XOR | `FR-POS-02`, `FR-POS-03` | `Posko` | `/api/shelters`, `/api/donations`, `/api/items`, `/api/needs`, `/api/procurements`, `/api/refugees`, `/api/distributions`, `/api/reports/*`, `/api/public/*` |
| Bahasa Antarmuka (ID / EN) | XOR | `FR-CFG-03` | — | `/api/config` |
| Donasi Uang | Opsional | `FR-DON-02` | `DonasiUang` | `/api/donations` |
| Narahubung (ContactPerson) | Opsional | `FR-DON-03` | `ContactPerson` | `/api/users`, `/api/donations`, `/api/needs`, `/api/public/overview` |
| Identifikasi Kebutuhan Bantuan | Opsional | `FR-REF-02` | `KebutuhanBantuan` | `/api/needs`, `/api/procurements` |
| Pemantauan Kedaluwarsa | Opsional | `FR-LOG-02` | `Stok`, `BarangLogistik` | `/api/items`, `/api/donations` |
| Pengadaan ke Pemasok | Opsional | `FR-PRO-01`, `FR-PRO-02` | `Pengadaan`, `Pemasok` | `/api/procurements` |
| Tanda Tangan / Paraf Digital | OR | `FR-DST-02` | `Distribusi` | `/api/distributions` |
| Prioritas Kelompok Rentan | Opsional | `FR-REF-03` | `Pengungsi` | `/api/refugees`, `/api/distributions` |
| Ekspor Laporan CSV | Opsional | `FR-REP-02` | `Donasi`, `Distribusi`, `Stok`, `KebutuhanBantuan` | `/api/reports/export.csv` |
| Portal Transparansi Publik | Opsional | `FR-PUB-01` | `Posko`, `KebutuhanBantuan`, `Donasi` | `/api/public/overview`, `/api/public/donate` |

---

## 9. Lampiran: Rekomendasi Teknologi dan Rencana Pengembangan

### 9.1 Rekomendasi Teknologi

| Lapisan | Pilihan Teknologi | Alasan |
| :--- | :--- | :--- |
| **Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS | Ekosistem modern, performa tinggi, dan cepat dikembangkan. |
| **UI & Animasi** | shadcn/ui, Framer Motion, Lucide Icons, Recharts | Tampilan bersih, profesional, dengan transisi/animasi halus dan grafik interaktif. |
| **Backend API** | Next.js Route Handlers (`/api/*`) + Zod | Satu repositori dengan validasi skema JSON yang aman dan terpadu. |
| **Basis Data** | PostgreSQL 15 + Prisma ORM | Pemodelan relasional kuat langsung dari 18 kelas domain dan transaksi stok atomik. |
| **Pengujian** | Vitest | Menguji validator konfigurasi SPL (`FR-CFG-01`) serta logika bisnis inti secara otomatis. |
| **Hosting Cloud** | Vercel + Neon/Supabase PostgreSQL | Mendukung *deployment* 2+ konfigurasi produk *live* dari 1 repositori GitHub via *environment variable*. |

### 9.2 Cara Variabilitas Diwujudkan

1. Setiap produk didefinisikan dalam file JSON terstruktur di folder `config/products/` (misalnya `posko-ringkas.json`, `posko-terpadu.json`, `posko-ngo.json`).
2. Modul validator (`src/lib/spl/validator.ts`) membaca konfigurasi aktif berdasarkan `PRODUCT_CONFIG` dan memverifikasi aturan grup OR/XOR serta batasan lintas-pohon `C1–C4` (`FR-CFG-01`). Validasi dijalankan saat startup melalui `src/instrumentation.ts` (server menolak berjalan bila konfigurasi tidak valid), dan setiap *request* API juga dilindungi `configGuard()` yang mengembalikan `500 INVALID_PRODUCT_CONFIG` bila konfigurasi gagal dimuat.
3. Endpoint `GET /api/config` mengirimkan daftar fitur aktif ke frontend sehingga navigasi sidebar, tombol aksi, dan halaman hanya merender fitur yang aktif (`FR-CFG-02`).
4. Setiap endpoint API fitur opsional dilindungi oleh *feature guard* `requireFeature()` yang langsung mengembalikan HTTP `404 FEATURE_DISABLED` apabila fitur tersebut tidak aktif pada konfigurasi produk berjalan. Fitur `contactPerson` juga ditegakkan pada sesi login, manajemen pengguna, dan data narahubung publik.
5. Pembatasan lingkup posko mode `Posko Tunggal` (`FR-POS-02`) dipusatkan di `src/lib/spl/scope.ts` (`resolvePoskoScope`/`validatePoskoScope`) dan dipakai seluruh endpoint operasional serta laporan.

### 9.3 Rencana Pengembangan

1. **Iterasi 1 — Fondasi & SPL Core:** Setup proyek Next.js, skema Prisma, pemuat & validator konfigurasi SPL, autentikasi, serta endpoint/UI Inti (`Bencana`, `Wilayah`, `Posko`, `Pengungsi`).
2. **Iterasi 2 — Alur Logistik Inti:** Implementasi `BarangLogistik`, `Stok`, `DonasiBarang`, `Distribusi` dasar, dan Dashboard Ringkasan (rilis varian **P1: Posko Ringkas**).
3. **Iterasi 3 — Fitur Variabel Lanjutan:** Implementasi `DonasiUang`, `KebutuhanBantuan`, `Pengadaan` & `Pemasok`, `Pemantauan Kedaluwarsa`, `Tanda Tangan Digital`, `Ekspor CSV`, `Multi-Posko`, dan `Portal Transparansi Publik` (rilis varian **P2: Posko Terpadu**).
4. **Iterasi 4 — Pengujian, Deployment & Dokumentasi:** Pengujian otomatis Vitest dengan keterlacakan ID SRS, *deployment* 2 URL *live*, serta penyusunan dokumentasi akhir di `docs/` dan `README.md`.

**Catatan status per 29 Desember 2026:** Iterasi 1–3 telah selesai. Pengujian otomatis dan dokumentasi telah tersedia, sedangkan *deployment* dua konfigurasi produk *live* belum dilakukan dan tautan publiknya belum tersedia.
