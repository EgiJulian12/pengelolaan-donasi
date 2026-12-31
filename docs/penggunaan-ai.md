# Dokumentasi Proses Penggunaan AI — PoskoLog (Tugas 2)

Dokumen ini mencatat secara transparan pemanfaatan *Artificial Intelligence* (AI) dalam penyusunan SRS, perancangan arsitektur SPL, hingga implementasi kode perangkat lunak **PoskoLog**.

---

## 1. Model dan Tools yang Digunakan

- **Model AI:** Gemini 4 Hydrogen, mode penalaran Medium (ID model pada harness: `gemini-4-hydrogen-medium`)
- **Tools / Agent Harness:** Antigravity AI Coding Agent (terintegrasi langsung dengan workspace proyek, terminal, dan pembacaan dokumen PDF; versi mengikuti rilis Antigravity yang terpasang pada lingkungan pengembangan)
- **Visualisasi Diagram:** Mermaid.js (Class Diagram & Feature Model FODA)

---

## 2. Prompt Utama yang Digunakan (Teks Lengkap)

1. **Prompt 1 (Pemahaman Tugas 1 → Tugas 2 & Perencanaan Phase):**
   > `saya ingin kamu sebagai fullstack, system analisy, project manager, ai engineer. Pahami isi referensi tugas 2 bagaimana dengan di integrasikan dengan hasil pengerjaan saya di tugas 1 , jadi tugas 2 adalah pengembangan dari tugas 1, nah kamu pahami dulu, terus mari kita kerjakan tugas 2 dengan menjadikan beberapa phase supaya ringan dan paham terkait alur pengerjaan nya, jika ada yang kurang jelas atau tidak paham bisa ditanyakan dulu kepada saya`

2. **Prompt 2 (Lampiran Template SRS, Tech Stack & Pembagian Tim):**
   > `1. saya lupa ngirim formatnya, ini sudah saya lampirkan`
   > `2. untuk tech stack saya ingin kamu rekomendasikan dengan tech stack yang bisa membuat UI atau web nya bagus, sehingga tampilan nya keren, modern, clean, professional, bisa ada animasi , transisi , dan sebagainya`
   > `3. Front end egi, backend fawazi, srs akmal`

3. **Prompt 3 (Perbaikan & Penyempurnaan Domain Tugas 1):**
   > `jika di tugas 1 menurutmu ada yang janggal atau harus di revisi, maka perbaiki saja dan sesuaikan, referensi tugas 1 hanya sebagai gambaran, bukan berarti kamu harus menyesuaikan atau sama dengan tugas 1, jadi kamu bisa bantu saya memperbaiki supaya lebih bagus lagi project nya, fitur juga jika kurang pas bisa kamu bantu sarankan`

### 2.1 Prompt Lanjutan Pengembangan Frontend, UI/UX, dan Integrasi

Prompt berikut dilampirkan dalam teks aslinya sesuai percakapan pengembangan frontend dan integrasi aplikasi:

4. **Prompt 4 (Evaluasi tampilan awal):**
   > `saya ingin melihat tampilannya atau running web nya, bagaimana`

5. **Prompt 5 (Perbaikan desain dan alur publik):**
   > `oke sudah ada tampil, desain ui nya kurang menarik terlalu polos, kurang kreatif, bisa mungkin tambahkan foto bencana atau apa yang sesuai dengan judul, terus saya kira user bisa melihat bencana yang ada dimana saja dan bagaimana aja, lalu baru bisa mengirimkan donasi, jadi ibaratnya bukan fokus ke dashboard gitu,, tapi ini baru pemikiran saya, kalau saya salah kamu abaikan saja , tapi beri saja penjelasan yang bagus dan sesuai itu bagaimana`

6. **Prompt 6 (Penyederhanaan peran pengguna dan arahan desain):**
   > `untuk panitia contact person dan relawan kenapa ga jadi satu akun atau user saja, kan sama aja harusnya bagian dari panitia atau relawan,, terus desain ui nya masih kurang suka banget, terus keliatan banget layout atau tata letak desain dsb keliatan generate AI banget atau template banget, saya ingin kamu membuatnya jangan template, tapi dengan UI yang belum pernah kamu buat atau liat di internet, jadi kita buat desain yang benar benar baru`

7. **Prompt 7 (Pemilihan opsi desain):**
   > `oke biar hemat dan tidak rombak kode, kamu kkasih saya opsi desain ui nya dulu biar saya pilih yang saya suka`

8. **Prompt 8 (Contoh visual):**
   > `buat dalam contoh gambar aja, biar saya tahu desainnya gimana`

9. **Prompt 9 (Peta interaktif dan portal transparansi):**
   > `yang ke 2 bagus sih, apalagi benar benar live bisa milih daerah gitu di map bukan sekedar gambar aja, jadi interaktif gitu,, terus portal transparansi gunanya apa?`

10. **Prompt 10 (Integrasi portal transparansi ke halaman utama):**
    > `portal transparansi nya masuk di halaman utama aja, masukan sebagai key gitu kalau di dashboard, lalu tampilannya lebih suka pas kamu kasih contoh dari pada pas hasil coding nya, terus gimana kalau buatkan peta nya seperti itu yang 3d biar keliatan bagus, intinya percis mirip aslinya`

11. **Prompt 11 (Detail peta Indonesia/Jawa):**
    > `saya kurang suka bentuk nya aneh, mending bikin yang bentuk negara indonesia atau pulang jawa aja, jangan hanya lingkaran, tapi detailnya juga ada, kayak contour gunung, jalan atau apa, jadi bener bener detail kayak peta`

Catatan: prompt pengembangan backend (audit, rencana implementasi, eksekusi, penelusuran bug integrasi, dan dokumentasi) dilampirkan lengkap pada [`docs/backend/penggunaan-ai-backend.md`](backend/penggunaan-ai-backend.md).

### 2.2 Prompt Lanjutan Deployment, Audit Live, dan Sinkronisasi Dokumen (31 Desember 2026)

12. **Prompt 12 (Panduan deploy dua produk & database):**
    > `saya ingin mendeploy project ini, kalau ga salah ini ada web dengan scope yang berbeda kan, nah bagaimana cara deploy nya untuk kedua web dan database nya`

13. **Prompt 13 (Audit kedua URL live):**
    > `https://poskolog-ringkas.vercel.app/` `https://posko-terpadu.vercel.app/` — `saya ingin kamu sekalian cek lagi apakah ada yang salah, terutama kayaknya database nya ini salah`

14. **Prompt 14 (Eksekusi perbaikan Langkah 4):**
    > `oke kerjakan langkah 4`

15. **Prompt 15 (Pembaruan README):**
    > `readme belum kamu update jadi terbaru, update dulu sebelum saya push`

16. **Prompt 16 (Penyesuaian struktur dokumen dengan referensi Tugas 2):**
    > `@"docs/referensi/Tugas 2 - Pengembangan Software.pdf" untuk struktur saya ingin kamu sesuaikan dengan ini terutama dalam berkas docs yang .md, jadi jika tidak ada di urutan itu kamu isinya tambahkan di .md mana saja, jadi yang saya hapus itu kan yang tidak ada, jika menurut kamu penting maka masukan di .md yang mana atau apa`

**Respons & Hasil AI (Sesi 6):**
- Audit kedua URL live menemukan P1 dan P2 masih berbagi satu database Neon (ID posko/pengguna identik, donasi P2 muncul di P1) dan `AUTH_SECRET` belum diset (token bertanda tangan secret fallback diterima `200`). Hasil audit dirinci dalam tabel temuan dan tutorial pemisahan database.
- Perbaikan kode: `prisma/seed-plan.ts` + `prisma/seed.ts` sadar-produk, guard donasi uang pada `GET`/`PATCH /api/donations`, cakupan posko tunggal pada `GET /api/disasters`, filter peran `CONTACT_PERSON` pada `GET /api/users`, penghapusan data mock pada `src/app/page.tsx`, serta 8 pengujian baru (`seed-plan.test.ts`, `spl-guards.test.ts`) — total 25 pengujian / 7 berkas.
- Dokumentasi diperbarui: `README.md` (tautan live, bagian *Deployment ke Vercel*, status `NFR-09`), `docs/SRS.md` (dipulihkan dan disesuaikan dengan implementasi terbaru: 10 enumerasi, alur konfirmasi donasi publik, aturan bisnis 7–9, status deployment, NFR-08/09), `docs/arsitektur.md`, `docs/planning.md`, `docs/api.md`, `docs/keterlacakan.md`, `docs/qa-checklist.md`, serta dokumen backend. Berkas `docs/backend/audit_backend_srs.md` dan `docs/backend/implementation_plan.md` yang dihapus tidak dipulihkan karena merupakan artefak audit/rencana historis yang isinya sudah diringkas di `penggunaan-ai-backend.md` dan tidak diwajibkan struktur Tugas 2; isi teknis pentingnya (audit awal dan rencana 6 fase) sudah tercakup di sana.

---

## 3. Catatan Bagian yang Dihasilkan AI vs Diverifikasi/Direvisi Kelompok

| Komponen | Dihasilkan oleh AI | Diverifikasi & Direvisi oleh Kelompok |
| :--- | :--- | :--- |
| **Dokumen SRS (`docs/SRS.md`)** | Menyusun struktur 9 bab sesuai Template SRS, merumuskan 18 fitur variabilitas, 4 batasan `C1–C4`, kebutuhan fungsional `FR-*`, Gherkin, dan matriks keterlacakan. | Kelompok memverifikasi kesesuaian istilah domain posko bencana (Egi, Fawazi, Akmal), memastikan seluruh baris petunjuk dan teks `[kurung siku]` terhapus, serta mengekspor versi PDF (`docs/SRS.pdf`). |
| **Perbaikan Model Domain** | Mengusulkan perbaikan dari Tugas 1: atribut autentikasi & multi-peran `Petugas`, kontrol saldo `DonasiUang` terhadap `Pengadaan`, serta kunci unik `Stok(poskoId, barangLogistikId)`. | Kelompok menyetujui revisi agar logika transaksi di dunia nyata lebih aman (mencegah stok negatif dan pengadaan melebihi saldo donasi uang). |
| **Kode SPL & REST API** | Mengimplementasikan `prisma/schema.prisma`, `src/lib/spl/validator.ts`, seluruh route handler `/api/*`, serta *feature guard* `requireFeature()`. | Kelompok memeriksa aturan bisnis, melakukan pengujian unit `vitest`, dan menguji perbedaan perilaku antara konfigurasi `posko-ringkas` dan `posko-terpadu`. |
| **Antarmuka UI & Animasi** | Membangun halaman Next.js + Tailwind CSS + Framer Motion + Recharts + Kanvas Tanda Tangan Digital, peta interaktif, serta alur donasi publik. | Kelompok meninjau tampilan responsif (desktop & mobile), memilih opsi desain, dan memastikan menu fitur nonaktif benar-benar tersembunyi. |
| **Deployment & Audit Live (31 Desember 2026)** | AI menyusun tutorial deploy dua proyek Vercel + dua database Neon, mengaudit kedua URL live, menemukan database yang masih dipakai bersama dan `AUTH_SECRET` fallback, lalu menyiapkan perbaikan kode (seed sadar-produk, guard fitur per varian, penghapusan data mock) serta pembaruan dokumentasi. | Kelompok mengeksekusi pemisahan database dan pengaturan `AUTH_SECRET` di dashboard Neon/Vercel, menguji ulang kedua URL live, dan memutuskan hasil audit ditindaklanjuti sebelum pengumpulan. |

---

## 4. Refleksi Kelompok: Kelebihan dan Keterbatasan AI

### Kelebihan AI
1. **Percepatan Analisis & Strukturisasi:** AI mampu memetakan 18 kelas domain Tugas 1 menjadi model variabilitas SPL dan dokumen SRS 9 bab secara terstruktur dan konsisten dengan ID keterlacakan.
2. **Konsistensi End-to-End:** Penamaan entitas, tipe data di Prisma, validasi Zod di API, hingga komponen UI dapat diselaraskan dalam satu alur kerja tanpa banyak miskomunikasi antar-lapisan.
3. **Produktivitas UI/UX:** AI membantu menyusun komponen antarmuka modern (Framer Motion, grafik Recharts, dan kanvas tanda tangan digital) dengan cepat.

### Keterbatasan AI
1. **Ketergantungan pada Konteks & Batasan Lingkungan:** AI perlu diarahkan untuk menyesuaikan detail teknis seperti isolasi jaringan saat build (misal menghindari ketergantungan font eksternal saat build offline) dan validasi ketersediaan Template SRS.
2. **Keputusan Domain Tetap di Tangan Manusia:** Keputusan mengenai varian produk mana yang realistis untuk posko darurat kecil vs posko utama, serta verifikasi akhir hasil deployment, tetap memerlukan penilaian dan pengujian langsung dari anggota kelompok.
