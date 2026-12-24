"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Layers,
  MapPin,
  PackageCheck,
  Radio,
  ShieldCheck,
  Users,
  Wallet,
  X,
  Box,
} from "lucide-react";
import type { ProductConfig } from "@/lib/spl/types";
import { JavaRadarMap } from "@/components/map/java-radar-map";

interface DisasterNode {
  id: string;
  namaKejadian: string;
  jenisBencana: string;
  tingkatKeparahan: string;
  image: string;
  koordinat: string;
  mapX: number;
  mapY: number;
  regionLabel: string;
  wilayah: { wilayah: { namaWilayah: string; kabupatenKota: string; kondisiAksesJalan: string } }[];
  posko: {
    id: string;
    namaPosko: string;
    alamatLokasi: string;
    kapasitasTampung: number;
    statusOperasional: string;
    _count: { pengungsi: number };
  }[];
}

interface NeedCard {
  id: string;
  jumlahDibutuhkan: number;
  tingkatPrioritas: string;
  barangLogistik: { id: string; namaBarang: string; satuanDasar: string };
  posko: { id: string; namaPosko: string };
}

interface CatalogItem {
  id: string;
  namaBarang: string;
  kategoriBarang: string;
  satuanDasar: string;
}

interface ContactPersonCard {
  id: string;
  namaLengkap: string;
  saluranKomunikasi: string | null;
  jamSiaga: string | null;
  areaLayananDonatur: string | null;
  posko: { id: string; namaPosko: string } | null;
}

const DISASTER_NODES: DisasterNode[] = [
  {
    id: "garut-selatan",
    namaKejadian: "Banjir Bandang & Longsor Garut Selatan",
    jenisBencana: "Banjir & Longsor",
    tingkatKeparahan: "KRITIS",
    image: "/images/disaster-flood.jpg",
    koordinat: "07°39'S 107°41'E",
    mapX: 60,
    mapY: 64,
    regionLabel: "GARUT SELATAN",
    wilayah: [
      {
        wilayah: {
          namaWilayah: "Kec. Pameungpeuk & Cikajang",
          kabupatenKota: "Kab. Garut, Jawa Barat",
          kondisiAksesJalan: "Terbuka sebagian untuk truk logistik & perahu karet",
        },
      },
    ],
    posko: [
      {
        id: "posko-1",
        namaPosko: "Posko Utama Pendopo Garut",
        alamatLokasi: "Jl. Kiansantang No. 2, Garut",
        kapasitasTampung: 350,
        statusOperasional: "AKTIF",
        _count: { pengungsi: 218 },
      },
      {
        id: "posko-2",
        namaPosko: "Posko Lapangan Pameungpeuk",
        alamatLokasi: "GOR Kec. Pameungpeuk, Garut",
        kapasitasTampung: 180,
        statusOperasional: "AKTIF",
        _count: { pengungsi: 134 },
      },
    ],
  },
  {
    id: "bandung-selatan",
    namaKejadian: "Luapan Sungai Citarum — Bandung Selatan",
    jenisBencana: "Banjir",
    tingkatKeparahan: "TINGGI",
    image: "/images/hero-relief.jpg",
    koordinat: "06°59'S 107°37'E",
    mapX: 46,
    mapY: 42,
    regionLabel: "KAB. BANDUNG",
    wilayah: [
      {
        wilayah: {
          namaWilayah: "Kec. Dayeuhkolot & Baleendah",
          kabupatenKota: "Kab. Bandung, Jawa Barat",
          kondisiAksesJalan: "Jalur utama terbuka penuh untuk kendaraan roda 4",
        },
      },
    ],
    posko: [
      {
        id: "posko-3",
        namaPosko: "Posko Terpadu Baleendah",
        alamatLokasi: "Gedung Serbaguna Baleendah",
        kapasitasTampung: 240,
        statusOperasional: "AKTIF",
        _count: { pengungsi: 145 },
      },
    ],
  },
  {
    id: "cianjur-utara",
    namaKejadian: "Gempa Dangkal & Pergeseran Tanah Cianjur",
    jenisBencana: "Gempa Bumi",
    tingkatKeparahan: "TINGGI",
    image: "/images/hero-relief.jpg",
    koordinat: "06°49'S 107°08'E",
    mapX: 29,
    mapY: 37,
    regionLabel: "CIANJUR",
    wilayah: [
      {
        wilayah: {
          namaWilayah: "Kec. Cugenang & Pacet",
          kabupatenKota: "Kab. Cianjur, Jawa Barat",
          kondisiAksesJalan: "Akses darurat dibuka 1 lajur (kendaraan kecil/pickup)",
        },
      },
    ],
    posko: [
      {
        id: "posko-4",
        namaPosko: "Posko Darurat Cugenang",
        alamatLokasi: "Lapangan Desa Gasol, Cianjur",
        kapasitasTampung: 200,
        statusOperasional: "AKTIF",
        _count: { pengungsi: 162 },
      },
    ],
  },
  {
    id: "tasik-selatan",
    namaKejadian: "Tanah Longsor Tasikmalaya Selatan",
    jenisBencana: "Tanah Longsor",
    tingkatKeparahan: "SEDANG",
    image: "/images/disaster-flood.jpg",
    koordinat: "07°35'S 108°10'E",
    mapX: 76,
    mapY: 56,
    regionLabel: "TASIKMALAYA",
    wilayah: [
      {
        wilayah: {
          namaWilayah: "Kec. Cipatujah & Karangnunggal",
          kabupatenKota: "Kab. Tasikmalaya, Jawa Barat",
          kondisiAksesJalan: "Pembersihan material longsor selesai 80%",
        },
      },
    ],
    posko: [
      {
        id: "posko-5",
        namaPosko: "Posko Siaga Karangnunggal",
        alamatLokasi: "Balai Desa Karangnunggal",
        kapasitasTampung: 120,
        statusOperasional: "AKTIF",
        _count: { pengungsi: 64 },
      },
    ],
  },
];

const FALLBACK_NEEDS: NeedCard[] = [
  {
    id: "n1",
    jumlahDibutuhkan: 40,
    tingkatPrioritas: "KRITIS",
    barangLogistik: { id: "i1", namaBarang: "Paket Obat P3K & Demam", satuanDasar: "Paket" },
    posko: { id: "posko-1", namaPosko: "Posko Utama Pendopo Garut" },
  },
  {
    id: "n2",
    jumlahDibutuhkan: 50,
    tingkatPrioritas: "TINGGI",
    barangLogistik: { id: "i2", namaBarang: "Susu Formula Balita", satuanDasar: "Kotak" },
    posko: { id: "posko-1", namaPosko: "Posko Utama Pendopo Garut" },
  },
  {
    id: "n3",
    jumlahDibutuhkan: 80,
    tingkatPrioritas: "TINGGI",
    barangLogistik: { id: "i3", namaBarang: "Selimut & Matras Darurat", satuanDasar: "Lembar" },
    posko: { id: "posko-2", namaPosko: "Posko Lapangan Pameungpeuk" },
  },
];

export default function HomePage() {
  const [config, setConfig] = useState<ProductConfig | null>(null);
  const [nodes, setNodes] = useState<DisasterNode[]>(DISASTER_NODES);
  const [selectedId, setSelectedId] = useState<string>(DISASTER_NODES[0].id);
  const [is3D, setIs3D] = useState(true);
  const [needs, setNeeds] = useState<NeedCard[]>(FALLBACK_NEEDS);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [contactPersons, setContactPersons] = useState<ContactPersonCard[]>([]);
  const [stats, setStats] = useState({
    totalBarangDiterima: 185,
    totalDonasiUang: 15000000,
    totalUnitDisalurkan: 112,
  });

  // Donate Modal
  const [donateTarget, setDonateTarget] = useState<{
    disasterName: string;
    poskoId: string;
    poskoName: string;
  } | null>(null);
  const [donateForm, setDonateForm] = useState({
    jenisDonasi: "BARANG" as "BARANG" | "UANG",
    namaDonatur: "",
    nomorKontak: "",
    alamatAsal: "",
    nominalUang: 250000,
    catatanPenerimaan: "",
    barangLogistikId: "",
    jumlahBarang: 1,
  });
  const [donateSuccess, setDonateSuccess] = useState("");
  const [donateError, setDonateError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => (r.ok ? r.json() : null))
      .then(setConfig)
      .catch(() => null);

    fetch("/api/public/overview")
      .then(async (r) => {
        if (!r.ok) return;
        const data = await r.json();
        if (data.disasters?.length) {
          const coords = [
            { x: 60, y: 64, k: "07°39'S 107°41'E", reg: "GARUT SELATAN", img: "/images/disaster-flood.jpg" },
            { x: 46, y: 42, k: "06°59'S 107°37'E", reg: "KAB. BANDUNG", img: "/images/hero-relief.jpg" },
            { x: 29, y: 37, k: "06°49'S 107°08'E", reg: "CIANJUR", img: "/images/hero-relief.jpg" },
            { x: 76, y: 56, k: "07°35'S 108°10'E", reg: "TASIKMALAYA", img: "/images/disaster-flood.jpg" },
          ];
          const dbNodes: DisasterNode[] = data.disasters
            .filter((d: DisasterNode) => d.posko?.length)
            .map((d: DisasterNode, i: number) => {
              const c = coords[i % coords.length];
              return {
                ...d,
                image: c.img,
                koordinat: c.k,
                mapX: c.x,
                mapY: c.y,
                regionLabel: d.wilayah[0]?.wilayah.kabupatenKota?.toUpperCase() || c.reg,
              };
            });
          if (dbNodes.length > 0) {
            setNodes(dbNodes);
            setSelectedId(dbNodes[0].id);
          }
        }
        if (data.urgentNeeds?.length) setNeeds(data.urgentNeeds);
        else setNeeds([]);
        if (data.catalog?.length) {
          setCatalog(data.catalog);
          setDonateForm((f) =>
            f.barangLogistikId ? f : { ...f, barangLogistikId: data.catalog[0].id }
          );
        } else {
          setCatalog([]);
        }
        if (data.contactPersons?.length) setContactPersons(data.contactPersons);
        else setContactPersons([]);
        if (data.transparency) setStats(data.transparency);
      })
      .catch(() => null);
  }, []);

  const activeNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];
  // Jangan tampilkan fitur opsional sebelum konfigurasi produk berhasil dimuat
  const publicEnabled = config?.features.publicPortal ?? false;
  const cashDonationEnabled = config?.features.cashDonation ?? false;
  const needsEnabled = config?.features.needsAssessment ?? false;

  const handleDonateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!donateTarget) return;
    setSubmitting(true);
    setDonateSuccess("");
    setDonateError("");

    try {
      const res = await fetch("/api/public/donate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          poskoId: donateTarget.poskoId,
          ...donateForm,
          jumlahBarang: donateForm.jenisDonasi === "BARANG" ? Number(donateForm.jumlahBarang) : undefined,
          nominalUang:
            donateForm.jenisDonasi === "UANG" ? Number(donateForm.nominalUang) : undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setDonateSuccess(
          `Berhasil! Nomor tanda terima: ${data.receiptNo}. Tim posko akan memverifikasi bantuan Anda.`
        );
        setDonateForm({
          jenisDonasi: donateForm.jenisDonasi,
          namaDonatur: "",
          nomorKontak: "",
          alamatAsal: "",
          nominalUang: 250000,
          catatanPenerimaan: "",
          barangLogistikId: catalog[0]?.id ?? "",
          jumlahBarang: 1,
        });
      } else {
        const data = await res.json().catch(() => null);
        setDonateError(
          data?.message || "Maaf, pengajuan donasi gagal dikirim. Silakan coba lagi."
        );
      }
    } catch {
      setDonateError("Terjadi kesalahan koneksi. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#060B16] text-slate-100 selection:bg-amber-500 selection:text-slate-950">
      {/* Ambient Radial Glow */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(56,189,248,0.12),_transparent_50%),radial-gradient(ellipse_at_bottom_right,_rgba(245,158,11,0.08),_transparent_50%)]" />

      {/* Top Floating Command Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060B16]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/15 text-cyan-300 shadow-[0_0_15px_rgba(56,189,248,0.25)]">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-tight text-white">
                  PoskoLog
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  <span className="h-1.5 w-1.5 animate-ping rounded-full bg-amber-400" />
                  3D CRISIS RADAR
                </span>
              </div>
              <p className="hidden font-mono text-[10px] text-slate-400 sm:block">
                VARIAN SPL: {config?.id ?? "posko-terpadu"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIs3D(!is3D)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 font-mono text-xs font-semibold text-cyan-300 transition hover:border-cyan-400/60"
            >
              <Box className="h-3.5 w-3.5" />
              {is3D ? "Mode 3D" : "Mode 2D"}
            </button>
            {config?.features.publicPortal && (
              <Link
                href="/portal"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 font-mono text-xs font-semibold text-cyan-300 transition hover:border-cyan-400/60"
              >
                <Compass className="h-3.5 w-3.5" />
                Portal Publik
              </Link>
            )}
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.3)] transition hover:bg-amber-400"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Portal Petugas
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-4 py-5 sm:px-6">
        {/* Integrated Public Transparency Bar (Only rendered when SPL publicPortal=true) */}
        {publicEnabled && (
          <div className="mb-5 grid gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-cyan-500/20 bg-slate-900/60 px-4 py-3 backdrop-blur-md">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Wilayah Terpantau
              </p>
              <p className="mt-0.5 flex items-center gap-2 text-xl font-bold text-white">
                <Radio className="h-4 w-4 text-amber-400" />
                {nodes.length} Titik Aktif
              </p>
            </div>
            <div className="rounded-2xl border border-cyan-500/20 bg-slate-900/60 px-4 py-3 backdrop-blur-md">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Transparansi Barang Masuk
              </p>
              <p className="mt-0.5 flex items-center gap-2 text-xl font-bold text-cyan-300">
                <PackageCheck className="h-4 w-4 text-cyan-400" />
                {stats.totalBarangDiterima} unit
              </p>
            </div>
            <div className="rounded-2xl border border-cyan-500/20 bg-slate-900/60 px-4 py-3 backdrop-blur-md">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Transparansi Donasi Dana
              </p>
              <p className="mt-0.5 flex items-center gap-2 text-xl font-bold text-amber-300">
                <Wallet className="h-4 w-4 text-amber-400" />
                Rp{(stats.totalDonasiUang / 1000000).toFixed(1)} Jt
              </p>
            </div>
            <div className="rounded-2xl border border-cyan-500/20 bg-slate-900/60 px-4 py-3 backdrop-blur-md">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Tersalurkan ke Pengungsi
              </p>
              <p className="mt-0.5 flex items-center gap-2 text-xl font-bold text-emerald-400">
                <Activity className="h-4 w-4 text-emerald-400" />
                {stats.totalUnitDisalurkan} unit
              </p>
            </div>
          </div>
        )}

        {/* Main 3D Isometric Command Canvas + Floating Glass Dossier */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* LEFT: 3D Isometric Interactive Topographic Map */}
          <div className="relative overflow-hidden rounded-3xl border border-cyan-500/25 bg-[#091224] p-4 shadow-[0_25px_70px_rgba(0,0,0,0.7)] lg:col-span-7">
            <div className="relative z-10 mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-sm font-bold text-white sm:text-base">
                  Radar Hologram 3D — Sebaran Bencana Jawa Barat
                </h1>
                <p className="text-xs text-slate-400">
                  Peta asli interaktif: geser, zoom, dan klik beacon wilayah untuk inspeksi posko
                </p>
              </div>
              <div className="flex items-center gap-3 font-mono text-[10px]">
                <span className="flex items-center gap-1 text-rose-400">
                  <span className="h-2 w-2 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" /> KRITIS
                </span>
                <span className="flex items-center gap-1 text-amber-400">
                  <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" /> TINGGI
                </span>
                <span className="flex items-center gap-1 text-cyan-400">
                  <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#38bdf8]" /> SEDANG
                </span>
              </div>
            </div>

            {/* Live Holographic Map Viewport */}
            <JavaRadarMap
              nodes={nodes}
              selectedId={activeNode.id}
              onSelect={setSelectedId}
              is3D={is3D}
            />
          </div>

          {/* RIGHT: Translucent Glass Inspection Panel */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeNode.id}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col justify-between rounded-3xl border border-cyan-500/20 bg-slate-900/75 p-5 shadow-2xl backdrop-blur-xl lg:col-span-5"
            >
              <div className="space-y-4">
                {/* Disaster Photo */}
                <div className="relative h-44 overflow-hidden rounded-2xl border border-slate-700/80">
                  <img
                    src={activeNode.image}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/images/disaster-flood.jpg";
                    }}
                    alt={activeNode.namaKejadian}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                  <div className="absolute left-3 top-3 flex gap-2">
                    <span className="rounded-full bg-rose-500/90 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      {activeNode.tingkatKeparahan}
                    </span>
                    <span className="rounded-full border border-white/20 bg-slate-950/75 px-2.5 py-0.5 font-mono text-[10px] text-cyan-300 backdrop-blur-sm">
                      <Compass className="mr-1 inline h-3 w-3" />
                      {activeNode.koordinat}
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3">
                    <h2 className="text-base font-bold text-white leading-snug">
                      {activeNode.namaKejadian}
                    </h2>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-300">
                      <MapPin className="h-3.5 w-3.5 text-amber-400" />
                      {activeNode.wilayah[0]?.wilayah.kabupatenKota}
                    </p>
                  </div>
                </div>

                {/* Road Access */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs text-slate-300">
                  <span className="font-mono text-[10px] font-bold uppercase text-cyan-400">
                    Kondisi Akses Logistik:
                  </span>
                  <p className="mt-1">{activeNode.wilayah[0]?.wilayah.kondisiAksesJalan}</p>
                </div>

                {/* Posko List */}
                <div className="space-y-2.5">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Posko Aktif di Wilayah Ini ({activeNode.posko.length})
                  </p>
                  {activeNode.posko.map((p) => {
                    const pct = Math.min(
                      100,
                      Math.round((p._count.pengungsi / p.kapasitasTampung) * 100)
                    );
                    return (
                      <div
                        key={p.id}
                        className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-bold text-white">{p.namaPosko}</h3>
                            <p className="text-[11px] text-slate-400">{p.alamatLokasi}</p>
                          </div>
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-400">
                            {p.statusOperasional}
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between font-mono text-[11px] text-slate-400">
                          <span className="flex items-center gap-1">
                            <Users className="h-3.5 w-3.5 text-cyan-400" />
                            {p._count.pengungsi} / {p.kapasitasTampung} pengungsi ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-amber-400"
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        {publicEnabled && (
                          <button
                            onClick={() =>
                              setDonateTarget({
                                disasterName: activeNode.namaKejadian,
                                poskoId: p.id,
                                poskoName: p.namaPosko,
                              })
                            }
                            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400"
                          >
                            <HeartHandshake className="h-4 w-4" />
                            Kirim Donasi ke Posko Ini
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Urgent Needs Compact */}
                {needsEnabled && (
                  <div className="rounded-2xl border border-slate-800 bg-slate-950/65 p-3.5">
                    <p className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-amber-400">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Kebutuhan Mendesak Lapangan
                    </p>
                    <div className="space-y-1.5">
                      {needs.slice(0, 3).map((n) => (
                        <div key={n.id} className="flex items-center justify-between text-xs">
                          <span className="text-slate-300">{n.barangLogistik.namaBarang}</span>
                          <span className="font-mono font-bold text-cyan-300">
                            {n.jumlahDibutuhkan} {n.barangLogistik.satuanDasar}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Narahubung donatur (FR-DON-03, hanya bila contactPerson aktif) */}
                {publicEnabled && contactPersons.length > 0 && (
                  <div className="rounded-2xl border border-slate-800 bg-slate-950/65 p-3.5">
                    <p className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-sky-400">
                      <HeartHandshake className="h-3.5 w-3.5" />
                      Narahubung Donatur
                    </p>
                    <div className="space-y-1.5 text-xs">
                      {contactPersons.map((cp) => (
                        <div key={cp.id} className="text-slate-300">
                          <span className="font-semibold text-white">{cp.namaLengkap}</span>
                          {cp.saluranKomunikasi ? ` • ${cp.saluranKomunikasi}` : ""}
                          {cp.jamSiaga ? ` • ${cp.jamSiaga}` : ""}
                          {cp.areaLayananDonatur ? ` • ${cp.areaLayananDonatur}` : ""}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-10 border-t border-slate-800/80 py-6 text-center font-mono text-[11px] text-slate-500">
        POSKOLOG 3D COMMAND RADAR // {config?.name ?? "Posko Utama Terpadu"} • Egi Julian (10223035)
        • Ahmad Fawazi (10223087) • Akmal Nursalim (10223102)
      </footer>

      {/* Donate Modal */}
      <AnimatePresence>
        {donateTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="w-full max-w-lg rounded-3xl border border-slate-700 bg-slate-900 p-6 text-slate-100 shadow-2xl"
            >
              <div className="mb-4 flex items-start justify-between border-b border-slate-800 pb-3">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-amber-400">
                    DISPATCH BANTUAN DONATUR
                  </span>
                  <h3 className="text-lg font-bold text-white">{donateTarget.poskoName}</h3>
                  <p className="text-xs text-slate-400">{donateTarget.disasterName}</p>
                </div>
                <button
                  onClick={() => {
                    setDonateTarget(null);
                    setDonateSuccess("");
                    setDonateError("");
                  }}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {donateSuccess ? (
                <div className="space-y-4 py-6 text-center">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
                  <p className="text-sm text-slate-200">{donateSuccess}</p>
                  <button
                    onClick={() => {
                      setDonateTarget(null);
                      setDonateSuccess("");
                      setDonateError("");
                    }}
                    className="rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-bold text-slate-950"
                  >
                    Tutup
                  </button>
                </div>
              ) : (
                <form onSubmit={handleDonateSubmit} className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDonateForm({ ...donateForm, jenisDonasi: "BARANG" })}
                      className={`rounded-xl border py-2 text-xs font-bold transition ${
                        donateForm.jenisDonasi === "BARANG"
                          ? "border-cyan-400 bg-cyan-500/20 text-cyan-300"
                          : "border-slate-700 text-slate-400"
                      }`}
                    >
                      Donasi Barang
                    </button>
                    {cashDonationEnabled && (
                      <button
                        type="button"
                        onClick={() => setDonateForm({ ...donateForm, jenisDonasi: "UANG" })}
                        className={`rounded-xl border py-2 text-xs font-bold transition ${
                          donateForm.jenisDonasi === "UANG"
                            ? "border-amber-400 bg-amber-500/20 text-amber-300"
                            : "border-slate-700 text-slate-400"
                        }`}
                      >
                        Donasi Uang
                      </button>
                    )}
                  </div>

                  <input
                    required
                    placeholder="Nama Donatur / Komunitas / Instansi"
                    value={donateForm.namaDonatur}
                    onChange={(e) => setDonateForm({ ...donateForm, namaDonatur: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      placeholder="No. WhatsApp / Telepon"
                      value={donateForm.nomorKontak}
                      onChange={(e) =>
                        setDonateForm({ ...donateForm, nomorKontak: e.target.value })
                      }
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                    />
                    <input
                      required
                      placeholder="Kota / Alamat Asal"
                      value={donateForm.alamatAsal}
                      onChange={(e) => setDonateForm({ ...donateForm, alamatAsal: e.target.value })}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                    />
                  </div>

                  {donateForm.jenisDonasi === "UANG" ? (
                    <input
                      type="number"
                      required
                      min={10000}
                      step={1}
                      placeholder="Nominal Donasi (IDR)"
                      value={donateForm.nominalUang}
                      onChange={(e) =>
                        setDonateForm({ ...donateForm, nominalUang: Number(e.target.value) })
                      }
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-amber-400"
                    />
                  ) : (
                    <>
                      <select
                        required
                        value={donateForm.barangLogistikId}
                        onChange={(e) =>
                          setDonateForm({ ...donateForm, barangLogistikId: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                      >
                        {catalog.length === 0 && <option value="">Katalog barang belum tersedia</option>}
                        {catalog.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.namaBarang} ({c.kategoriBarang})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        required
                        min={1}
                        placeholder="Jumlah"
                        value={donateForm.jumlahBarang}
                        onChange={(e) =>
                          setDonateForm({ ...donateForm, jumlahBarang: Number(e.target.value) })
                        }
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-cyan-400"
                      />
                      <textarea
                        required
                        rows={2}
                        placeholder="Rincian / catatan bantuan (misal: 10 dus air mineral, 5 selimut)"
                        value={donateForm.catatanPenerimaan}
                        onChange={(e) =>
                          setDonateForm({ ...donateForm, catatanPenerimaan: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                      />
                    </>
                  )}

                  {donateError && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                      {donateError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl bg-amber-500 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
                  >
                    {submitting ? "Mengirim..." : "Konfirmasi Pengajuan Donasi"}
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
