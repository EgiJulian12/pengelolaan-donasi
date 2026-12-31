import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { loadProductConfig } from "../src/lib/spl/validator";
import { buildSeedPlan } from "./seed-plan";

const prisma = new PrismaClient();

async function main() {
  // Seed mengikuti PRODUCT_CONFIG agar data awal konsisten dengan varian produk
  // (mis. posko-ringkas tidak dibuatkan posko lapangan, donasi uang, atau akun ContactPerson).
  const config = loadProductConfig();
  const plan = buildSeedPlan(config);
  console.log(
    `[Seed] Konfigurasi produk aktif: ${config.id} ` +
      `(posko lapangan: ${plan.secondaryShelter ? "ya" : "tidak"}, ` +
      `donasi uang: ${plan.cashDonation ? "ya" : "tidak"}, ` +
      `ContactPerson: ${plan.contactPerson ? "ya" : "tidak"}, ` +
      `kebutuhan bantuan: ${plan.needsAssessment ? "ya" : "tidak"}, ` +
      `pemasok: ${plan.procurement ? "ya" : "tidak"}, ` +
      `kedaluwarsa: ${plan.expiryTracking ? "ya" : "tidak"})`
  );

  const existingUser = await prisma.petugas.findUnique({
    where: { email: "panitia@poskolog.id" },
  });

  if (existingUser) {
    console.log("[Seed] Data awal sudah ada, melewati proses seed.");
    return;
  }

  const passwordHash = await bcrypt.hash("password123", 10);

  // 1. Bencana & Wilayah
  const bencana1 = await prisma.bencana.create({
    data: {
      namaKejadian: "Banjir Bandang & Longsor Garut Selatan",
      jenisBencana: "Banjir & Longsor",
      tanggalMulai: new Date("2026-12-10T00:00:00Z"),
      tingkatKeparahan: "KRITIS",
    },
  });

  const wilayah1 = await prisma.wilayah.create({
    data: {
      namaWilayah: "Kec. Pameungpeuk & Cikajang",
      kecamatan: "Pameungpeuk",
      kabupatenKota: "Kab. Garut, Jawa Barat",
      provinsi: "Jawa Barat",
      kondisiAksesJalan: "Terbuka sebagian untuk truk logistik & perahu karet",
    },
  });

  await prisma.bencanaWilayah.create({
    data: { bencanaId: bencana1.id, wilayahId: wilayah1.id },
  });

  // 2. Posko Utama (selalu) & Posko Lapangan (hanya varian Multi-Posko)
  const poskoUtama = await prisma.posko.create({
    data: {
      namaPosko: "Posko Utama Pendopo Garut",
      alamatLokasi: "Jl. Kiansantang No. 2, Garut",
      tanggalDidirikan: new Date("2026-12-10T08:00:00Z"),
      kapasitasTampung: 350,
      statusOperasional: "AKTIF",
      // Rekening tujuan transfer hanya relevan bila Donasi Uang aktif.
      namaBank: plan.cashDonation ? "BNI" : null,
      nomorRekening: plan.cashDonation ? "0123456789" : null,
      namaPemilikRekening: plan.cashDonation ? "PoskoLog Tanggap Darurat Garut" : null,
      bencanaId: bencana1.id,
      wilayahId: wilayah1.id,
    },
  });

  const poskoLapangan = plan.secondaryShelter
    ? await prisma.posko.create({
        data: {
          namaPosko: "Posko Lapangan Pameungpeuk",
          alamatLokasi: "GOR Kec. Pameungpeuk, Garut",
          tanggalDidirikan: new Date("2026-12-11T08:00:00Z"),
          kapasitasTampung: 180,
          statusOperasional: "AKTIF",
          namaBank: plan.cashDonation ? "BRI" : null,
          nomorRekening: plan.cashDonation ? "0987654321" : null,
          namaPemilikRekening: plan.cashDonation
            ? "PoskoLog Tanggap Darurat Pameungpeuk"
            : null,
          bencanaId: bencana1.id,
          wilayahId: wilayah1.id,
        },
      })
    : null;

  // 3. Petugas Demo (satu akun per peran, sandi semua: password123)
  const petugasPanitia = await prisma.petugas.create({
    data: {
      namaLengkap: "Egi Julian (Koordinator)",
      email: "panitia@poskolog.id",
      passwordHash,
      nomorTelepon: "081223344551",
      asalKomunitasAtauInstansi: "BPBD Garut",
      jadwalShift: "Pagi (07:00 - 15:00)",
      roles: ["PANITIA"],
      aktif: true,
      poskoId: poskoUtama.id,
      panitia: {
        create: {
          jabatanKepanitiaan: "Ketua Logistik Posko",
          wewenangPengadaan: "Penuh",
        },
      },
    },
  });

  if (plan.contactPerson) {
    await prisma.petugas.create({
      data: {
        namaLengkap: "Akmal Nursalim (Narahubung)",
        email: "cp@poskolog.id",
        passwordHash,
        nomorTelepon: "081223344552",
        asalKomunitasAtauInstansi: "Relawan Nusantara",
        jadwalShift: "Siaga Harian (08:00 - 20:00)",
        roles: ["CONTACT_PERSON"],
        aktif: true,
        poskoId: poskoUtama.id,
        contactPerson: {
          create: {
            saluranKomunikasi: "WhatsApp & Hotline Posko",
            jamSiaga: "08:00 - 20:00 WIB",
            areaLayananDonatur: "Wilayah Jawa Barat",
          },
        },
      },
    });
  }

  await prisma.petugas.create({
    data: {
      namaLengkap: "Ahmad Fawazi (Relawan)",
      email: "relawan@poskolog.id",
      passwordHash,
      nomorTelepon: "081223344553",
      asalKomunitasAtauInstansi: "PMI Tasikmalaya",
      jadwalShift: "Siang (13:00 - 21:00)",
      roles: ["RELAWAN"],
      aktif: true,
      poskoId: poskoUtama.id,
      relawan: {
        create: {
          areaTugasLapangan: "Distribusi Sektor A & B",
          keahlianKhusus: "Logistik & P3K",
        },
      },
    },
  });
  const petugasDemo = petugasPanitia;

  // 4. Katalog Barang Logistik
  const beras = await prisma.barangLogistik.create({
    data: {
      namaBarang: "Beras Premium 5kg",
      kategoriBarang: "Pangan",
      satuanDasar: "Karung",
      apakahMudahKedaluwarsa: true,
    },
  });

  const susuBalita = await prisma.barangLogistik.create({
    data: {
      namaBarang: "Susu Formula Balita",
      kategoriBarang: "Pangan",
      satuanDasar: "Kotak",
      apakahMudahKedaluwarsa: true,
    },
  });

  const selimut = await prisma.barangLogistik.create({
    data: {
      namaBarang: "Selimut & Matras Darurat",
      kategoriBarang: "Sandang",
      satuanDasar: "Lembar",
      apakahMudahKedaluwarsa: false,
    },
  });

  const obatP3K = await prisma.barangLogistik.create({
    data: {
      namaBarang: "Paket Obat P3K & Demam",
      kategoriBarang: "Kesehatan",
      satuanDasar: "Paket",
      apakahMudahKedaluwarsa: true,
    },
  });

  // 5. Stok Awal
  const nearExpiryDate = new Date();
  nearExpiryDate.setDate(nearExpiryDate.getDate() + 10);
  const expiryDate = plan.expiryTracking ? nearExpiryDate : null;
  const longExpiryDate = plan.expiryTracking ? new Date("2027-08-01T00:00:00Z") : null;

  const stokBeras = await prisma.stok.create({
    data: {
      poskoId: poskoUtama.id,
      barangLogistikId: beras.id,
      jumlahTersedia: 60,
      lokasiPenyimpanan: "Gudang A1",
      tanggalKedaluwarsaTerdekat: longExpiryDate,
    },
  });

  await prisma.stok.create({
    data: {
      poskoId: poskoUtama.id,
      barangLogistikId: susuBalita.id,
      jumlahTersedia: 25,
      lokasiPenyimpanan: "Gudang Dingin B1",
      tanggalKedaluwarsaTerdekat: expiryDate,
    },
  });

  // Stok selimut diletakkan di posko lapangan bila ada; pada varian Posko Tunggal
  // stok tersebut disimpan di posko utama.
  await prisma.stok.create({
    data: {
      poskoId: poskoLapangan?.id ?? poskoUtama.id,
      barangLogistikId: selimut.id,
      jumlahTersedia: 45,
      lokasiPenyimpanan: poskoLapangan ? "Tenda Logistik 2" : "Gudang A1",
    },
  });

  // 6. Pengungsi
  const pengungsi1 = await prisma.pengungsi.create({
    data: {
      namaLengkap: "Siti Aminah",
      nomorIdentitas: "3205014501900001",
      usia: 68,
      jenisKelamin: "Perempuan",
      kelompokRentan: "LANSIA",
      kondisiKesehatan: "Hipertensi ringan",
      poskoId: poskoUtama.id,
    },
  });

  await prisma.pengungsi.create({
    data: {
      namaLengkap: "Budi Santoso",
      nomorIdentitas: "3205011203850002",
      usia: 34,
      jenisKelamin: "Laki-laki",
      kelompokRentan: "TIDAK_ADA",
      kondisiKesehatan: "Sehat",
      poskoId: poskoUtama.id,
    },
  });

  if (poskoLapangan) {
    await prisma.pengungsi.create({
      data: {
        namaLengkap: "Rina Marlina",
        nomorIdentitas: "3205016007230003",
        usia: 3,
        jenisKelamin: "Perempuan",
        kelompokRentan: "BALITA",
        kondisiKesehatan: "Sehat",
        poskoId: poskoLapangan.id,
      },
    });
  }

  // 7. Donatur & Donasi Awal
  const donatur1 = await prisma.donatur.create({
    data: {
      namaDonatur: "Komunitas Peduli Jabar",
      jenisDonatur: "KOMUNITAS",
      nomorKontak: "081322223333",
      alamatAsal: "Bandung",
    },
  });

  await prisma.donasi.create({
    data: {
      nomorTandaTerima: "DON-SEED-001",
      jenisDonasi: "BARANG",
      catatanPenerimaan: "Bantuan awal logistik pangan",
      poskoId: poskoUtama.id,
      donaturId: donatur1.id,
      petugasId: petugasDemo.id,
      barang: {
        create: {
          barangLogistikId: beras.id,
          jumlahBarang: 65,
          satuan: "Karung",
          kondisiKelayakan: "LAYAK",
          tanggalKedaluwarsa: longExpiryDate,
        },
      },
    },
  });

  // Donasi uang hanya dibuat bila fitur cashDonation aktif.
  if (plan.cashDonation) {
    await prisma.donasi.create({
      data: {
        nomorTandaTerima: "DON-SEED-002",
        jenisDonasi: "UANG",
        catatanPenerimaan: "Dana operasional pengadaan obat & susu",
        poskoId: poskoUtama.id,
        donaturId: donatur1.id,
        petugasId: petugasDemo.id,
        uang: {
          create: {
            nominalUang: 15000000,
            mataUang: "IDR",
            caraPenyerahan: "Transfer Bank",
            peruntukanDana: "Pengadaan Logistik Darurat",
          },
        },
      },
    });
  }

  // 8. Kebutuhan Bantuan (hanya bila needsAssessment aktif) & Pemasok (hanya bila procurement aktif)
  if (plan.needsAssessment) {
    await prisma.kebutuhanBantuan.create({
      data: {
        poskoId: poskoUtama.id,
        barangLogistikId: obatP3K.id,
        jumlahDibutuhkan: 40,
        tingkatPrioritas: "KRITIS",
        statusPemenuhan: "BELUM_TERPENUHI",
      },
    });

    await prisma.kebutuhanBantuan.create({
      data: {
        poskoId: poskoUtama.id,
        barangLogistikId: susuBalita.id,
        jumlahDibutuhkan: 50,
        tingkatPrioritas: "TINGGI",
        statusPemenuhan: "TERPENUHI_SEBAGIAN",
      },
    });
  }

  if (plan.procurement) {
    await prisma.pemasok.create({
      data: {
        namaPemasok: "Apotek & Alkes Sehat Sentosa",
        jenisUsaha: "Farmasi & Alat Kesehatan",
        alamatToko: "Jl. Ahmad Yani No. 45, Garut",
        nomorKontak: "0262-231445",
      },
    });
  }

  // 9. Riwayat Distribusi Awal
  await prisma.distribusi.create({
    data: {
      stokId: stokBeras.id,
      pengungsiId: pengungsi1.id,
      petugasId: petugasDemo.id,
      jumlahDisalurkan: 5,
      keteranganPenyaluran: "Penyaluran beras keluarga lansia",
    },
  });

  console.log(`[Seed] Data awal PoskoLog (${config.id}) berhasil dibuat.`);
}

main()
  .catch((e) => {
    console.error("[Seed] Gagal:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
