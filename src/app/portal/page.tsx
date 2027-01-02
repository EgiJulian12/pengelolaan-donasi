"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Clock,
  Globe,
  HeartHandshake,
  MapPin,
  PackageCheck,
  PhoneCall,
  Radio,
  Search,
  ShieldAlert,
  ShieldCheck,
  Truck,
  Users,
  Wallet,
} from "lucide-react";
import { FadeIn } from "@/components/ui/motion-primitives";
import { PublicDonateFlow } from "@/components/public-donate-flow";
import { HoloLoading, HoloSpinner } from "@/components/ui/holo-loader";
import { PoskoLogLogo, PoskoLogWordmark } from "@/components/ui/poskolog-logo";

interface PoskoPublic {
  id: string;
  namaPosko: string;
  alamatLokasi: string;
  kapasitasTampung: number;
  statusOperasional: string;
  namaBank: string | null;
  nomorRekening: string | null;
  namaPemilikRekening: string | null;
  _count: { pengungsi: number };
}

interface OverviewData {
  shelters: PoskoPublic[];
  urgentNeeds: {
    id: string;
    jumlahDibutuhkan: number;
    tingkatPrioritas: string;
    statusPemenuhan: string;
    barangLogistik: { namaBarang: string; satuanDasar: string };
    posko: { id?: string; namaPosko: string };
  }[];
  catalog: { id: string; namaBarang: string; kategoriBarang: string; satuanDasar: string }[];
  contactPersons: {
    id: string;
    namaLengkap: string;
    saluranKomunikasi: string | null;
    jamSiaga: string | null;
    areaLayananDonatur: string | null;
    posko: { id: string; namaPosko: string } | null;
  }[];
  transparency: {
    totalBarangDiterima: number;
    totalDonasiUang: number;
    totalUnitDisalurkan: number;
  };
  features?: { cashDonation: boolean; needsAssessment: boolean };
}

interface TrackedDonation {
  nomorTandaTerima: string;
  jenisDonasi: "BARANG" | "UANG";
  statusKonfirmasi: string;
  tanggalTerima: string;
  catatanPenerimaan: string | null;
  diverifikasiPada: string | null;
  catatanVerifikasi: string | null;
  namaDonatur: string;
  posko: { namaPosko: string; alamatLokasi: string };
  barang: {
    namaBarang: string;
    jumlahBarang: number;
    satuan: string;
    kondisiKelayakan: string;
    kurir: string | null;
    nomorResi: string | null;
    tanggalKirim: string | null;
  } | null;
  uang: {
    nominalUang: number;
    caraPenyerahan: string;
    peruntukanDana: string;
    bankPengirim: string | null;
    namaPengirim: string | null;
    nomorReferensi: string | null;
    tanggalTransfer: string | null;
    buktiTransfer: string | null;
  } | null;
  rekening: {
    namaBank: string | null;
    nomorRekening: string | null;
    namaPemilikRekening: string | null;
    ringkasan: string | null;
  } | null;
}

const STATUS_META: Record<
  string,
  { label: string; tone: string; desc: string }
> = {
  MENUNGGU_DONOR: {
    label: "MENUNGGU DONOR",
    tone: "border-slate-500/50 bg-slate-500/15 text-slate-300",
    desc: "Pengajuan sudah tercatat. Donor belum mengirim barang / belum transfer dana.",
  },
  MENUNGGU_PETUGAS: {
    label: "MENUNGGU VERIFIKASI PETUGAS",
    tone: "border-amber-400/50 bg-amber-500/15 text-amber-300",
    desc: "Donor sudah mengonfirmasi pengiriman/transfer. Petugas sedang memeriksa & memverifikasi.",
  },
  TERVERIFIKASI: {
    label: "TERVERIFIKASI",
    tone: "border-emerald-400/50 bg-emerald-500/15 text-emerald-300",
    desc: "Petugas sudah menerima barang di posko / memverifikasi dana masuk rekening.",
  },
  DIBATALKAN: {
    label: "DIBATALKAN",
    tone: "border-rose-400/50 bg-rose-500/15 text-rose-300",
    desc: "Pengajuan dibatalkan oleh donatur atau ditolak petugas.",
  },
};

function statusMeta(status: string) {
  return (
    STATUS_META[status] ?? {
      label: status,
      tone: "border-slate-500/50 bg-slate-500/15 text-slate-300",
      desc: "",
    }
  );
}

const fmtDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";

export default function PublicPortalPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [disabled, setDisabled] = useState(false);
  const [loadingOverview, setLoadingOverview] = useState(true);

  const [receiptQuery, setReceiptQuery] = useState("");
  const [tracking, setTracking] = useState<TrackedDonation | null>(null);
  const [trackingError, setTrackingError] = useState("");
  const [trackingLoading, setTrackingLoading] = useState(false);

  useEffect(() => {
    fetch("/api/public/overview")
      .then(async (res) => {
        if (res.status === 404) {
          setDisabled(true);
          return;
        }
        if (res.ok) {
          const d: OverviewData = await res.json();
          setData(d);
        }
      })
      .catch(() => setDisabled(true))
      .finally(() => setLoadingOverview(false));
  }, []);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const no = receiptQuery.trim();
    if (!no) return;
    setTrackingError("");
    setTracking(null);
    setTrackingLoading(true);
    try {
      const res = await fetch(`/api/public/donate?receiptNo=${encodeURIComponent(no)}`);
      const resData = await res.json().catch(() => null);
      if (!res.ok) {
        setTrackingError(resData?.message || "Nomor tanda terima tidak ditemukan.");
        return;
      }
      setTracking(resData.donation as TrackedDonation);
    } catch {
      setTrackingError("Terjadi kesalahan koneksi. Silakan coba lagi.");
    } finally {
      setTrackingLoading(false);
    }
  };

  if (disabled) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#060B16] p-6 text-center text-slate-100">
        <ShieldAlert className="mb-3 h-10 w-10 text-amber-400" />
        <h1 className="text-lg font-bold text-white">Portal Transparansi Tidak Aktif</h1>
        <p className="mt-1 text-sm text-slate-400">
          Varian produk yang berjalan saat ini tidak mengaktifkan fitur Portal Transparansi Publik.
        </p>
        <Link href="/" className="mt-4 text-sm font-semibold text-amber-400 hover:underline">
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const totalPengungsi = data?.shelters.reduce((a, s) => a + s._count.pengungsi, 0) ?? 0;
  const totalKapasitas = data?.shelters.reduce((a, s) => a + s.kapasitasTampung, 0) ?? 0;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#060B16] text-slate-100 selection:bg-amber-500 selection:text-slate-950">
      {/* Ambient Radial Glow (sama dengan beranda) */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(56,189,248,0.12),_transparent_50%),radial-gradient(ellipse_at_bottom_right,_rgba(245,158,11,0.08),_transparent_50%)]" />

      {/* Top Command Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060B16]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/35 bg-[#071324] shadow-[0_0_18px_rgba(34,211,238,0.22)]">
              <PoskoLogLogo className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <PoskoLogWordmark className="text-base" />
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-cyan-300">
                  <Globe className="h-3 w-3" />
                  PORTAL TRANSPARANSI PUBLIK
                </span>
              </div>
              <p className="hidden font-mono text-[10px] text-slate-400 sm:block">
                Informasi kebutuhan posko, penyaluran bantuan &amp; pengajuan donasi
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2 font-mono text-xs font-semibold text-cyan-300 transition hover:border-cyan-400/60"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Peta Radar</span>
              <span className="sm:hidden">Beranda</span>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.3)] transition hover:bg-amber-400"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Portal Petugas
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        {loadingOverview ? (
          <HoloLoading
            variant="dashboard"
            label="MEMUAT PORTAL TRANSPARANSI"
            sublabel="Mengambil data posko, kebutuhan mendesak, dan transparansi donasi"
          />
        ) : (
          <>
        {/* Statistik Transparansi */}
        <FadeIn className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-cyan-500/20 bg-slate-900/60 px-4 py-3 backdrop-blur-md">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Posko Aktif
            </p>
            <p className="mt-0.5 flex items-center gap-2 text-xl font-bold text-white">
              <Radio className="h-4 w-4 text-amber-400" />
              {data?.shelters.length ?? 0} Posko
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-slate-500">
              {totalPengungsi} / {totalKapasitas} pengungsi
            </p>
          </div>
          <div className="rounded-2xl border border-cyan-500/20 bg-slate-900/60 px-4 py-3 backdrop-blur-md">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Transparansi Barang Masuk
            </p>
            <p className="mt-0.5 flex items-center gap-2 text-xl font-bold text-cyan-300">
              <PackageCheck className="h-4 w-4 text-cyan-400" />
              {data?.transparency.totalBarangDiterima ?? 0} unit
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-slate-500">
              Barang layak &amp; terverifikasi
            </p>
          </div>
          <div className="rounded-2xl border border-cyan-500/20 bg-slate-900/60 px-4 py-3 backdrop-blur-md">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Transparansi Donasi Dana
            </p>
            <p className="mt-0.5 flex items-center gap-2 text-xl font-bold text-amber-300">
              <Wallet className="h-4 w-4 text-amber-400" />
              Rp{(data?.transparency.totalDonasiUang ?? 0).toLocaleString("id-ID")}
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-slate-500">
              Dana terverifikasi masuk rekening
            </p>
          </div>
          <div className="rounded-2xl border border-cyan-500/20 bg-slate-900/60 px-4 py-3 backdrop-blur-md">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Tersalurkan ke Pengungsi
            </p>
            <p className="mt-0.5 flex items-center gap-2 text-xl font-bold text-emerald-400">
              <Activity className="h-4 w-4 text-emerald-400" />
              {data?.transparency.totalUnitDisalurkan ?? 0} unit
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-slate-500">Total distribusi tercatat</p>
          </div>
        </FadeIn>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* KOLOM KIRI */}
          <div className="space-y-5 lg:col-span-7">
            {/* Kebutuhan Mendesak */}
            <FadeIn delay={0.05}>
              <section className="rounded-3xl border border-cyan-500/20 bg-slate-900/75 p-5 shadow-2xl backdrop-blur-xl">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                      <AlertTriangle className="h-4 w-4 text-amber-400" />
                      Kebutuhan Mendesak Posko
                    </h2>
                    <p className="text-xs text-slate-400">
                      Barang logistik yang paling dibutuhkan saat ini
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  {data?.urgentNeeds.length ? (
                    data.urgentNeeds.map((n) => (
                      <div
                        key={n.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {n.barangLogistik.namaBarang}
                          </p>
                          <p className="text-xs text-slate-400">
                            {n.posko.namaPosko} • Butuh{" "}
                            <span className="font-mono text-cyan-300">
                              {n.jumlahDibutuhkan} {n.barangLogistik.satuanDasar}
                            </span>
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                            n.tingkatPrioritas === "KRITIS"
                              ? "border-rose-500/50 bg-rose-500/15 text-rose-300"
                              : n.tingkatPrioritas === "TINGGI"
                              ? "border-amber-400/50 bg-amber-500/15 text-amber-300"
                              : "border-cyan-500/40 bg-cyan-500/10 text-cyan-300"
                          }`}
                        >
                          {n.tingkatPrioritas}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-sm text-slate-400">
                      Semua kebutuhan saat ini terpenuhi.
                    </p>
                  )}
                </div>
              </section>
            </FadeIn>

            {/* Status Posko */}
            <FadeIn delay={0.1}>
              <section className="rounded-3xl border border-cyan-500/20 bg-slate-900/75 p-5 shadow-2xl backdrop-blur-xl">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
                  <MapPin className="h-4 w-4 text-cyan-400" />
                  Status Posko Pengungsian
                </h2>
                <div className="space-y-2.5">
                  {data?.shelters.map((s) => {
                    const pct = Math.min(
                      100,
                      Math.round((s._count.pengungsi / Math.max(1, s.kapasitasTampung)) * 100)
                    );
                    return (
                      <div
                        key={s.id}
                        className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-white">{s.namaPosko}</p>
                            <p className="text-[11px] text-slate-400">{s.alamatLokasi}</p>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                              s.statusOperasional === "AKTIF"
                                ? "bg-emerald-500/15 text-emerald-400"
                                : "bg-amber-500/15 text-amber-400"
                            }`}
                          >
                            {s.statusOperasional}
                          </span>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between font-mono text-[11px] text-slate-400">
                          <span className="flex items-center gap-1">
                            <Users className="h-3.5 w-3.5 text-cyan-400" />
                            {s._count.pengungsi} / {s.kapasitasTampung} pengungsi ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-amber-400"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  {data && data.shelters.length === 0 && (
                    <p className="text-sm text-slate-400">Belum ada data posko.</p>
                  )}
                </div>
              </section>
            </FadeIn>

            {/* Narahubung */}
            {data && data.contactPersons.length > 0 && (
              <FadeIn delay={0.12}>
                <section className="rounded-3xl border border-cyan-500/20 bg-slate-900/75 p-5 shadow-2xl backdrop-blur-xl">
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
                    <HeartHandshake className="h-4 w-4 text-sky-400" />
                    Narahubung Donatur
                  </h2>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {data.contactPersons.map((cp) => (
                      <div
                        key={cp.id}
                        className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs text-slate-300"
                      >
                        <p className="text-sm font-semibold text-white">{cp.namaLengkap}</p>
                        {cp.posko && (
                          <p className="mt-1 flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-sky-400" />
                            {cp.posko.namaPosko}
                          </p>
                        )}
                        {cp.saluranKomunikasi && (
                          <p className="mt-1 flex items-center gap-1.5">
                            <PhoneCall className="h-3.5 w-3.5 text-sky-400" />
                            {cp.saluranKomunikasi}
                          </p>
                        )}
                        {cp.jamSiaga && (
                          <p className="mt-1 flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-sky-400" />
                            {cp.jamSiaga}
                          </p>
                        )}
                        {cp.areaLayananDonatur && (
                          <p className="mt-1 text-slate-400">Area layanan: {cp.areaLayananDonatur}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              </FadeIn>
            )}
          </div>

          {/* KOLOM KANAN */}
          <div className="space-y-5 lg:col-span-5">
            {/* Lacak Donasi */}
            <FadeIn delay={0.08}>
              <section className="rounded-3xl border border-cyan-500/20 bg-slate-900/75 p-5 shadow-2xl backdrop-blur-xl">
                <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                  <Search className="h-4 w-4 text-cyan-400" />
                  Lacak Status Donasi
                </h2>
                <p className="mb-3 mt-0.5 text-xs text-slate-400">
                  Masukkan nomor tanda terima (mis. <span className="font-mono">PUB-XXXX</span>)
                  untuk melihat status pengajuan donasi Anda.
                </p>
                <form onSubmit={handleTrack} className="flex gap-2">
                  <input
                    value={receiptQuery}
                    onChange={(e) => setReceiptQuery(e.target.value)}
                    placeholder="Nomor tanda terima"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-cyan-400"
                  />
                  <button
                    type="submit"
                    disabled={trackingLoading}
                    className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-60"
                  >
                    {trackingLoading && <HoloSpinner size={14} />}
                    {trackingLoading ? "Mencari..." : "Lacak"}
                  </button>
                </form>
                {trackingError && (
                  <p className="mt-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                    {trackingError}
                  </p>
                )}
                {tracking && (
                  <div className="mt-3 space-y-3 rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs text-slate-400">
                          {tracking.nomorTandaTerima}
                        </p>
                        <p className="text-sm font-bold text-white">{tracking.namaDonatur}</p>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                          statusMeta(tracking.statusKonfirmasi).tone
                        }`}
                      >
                        {statusMeta(tracking.statusKonfirmasi).label}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {statusMeta(tracking.statusKonfirmasi).desc}
                    </p>

                    {/* Timeline langkah pengajuan donasi */}
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { key: "step-0", t: "1. Diajukan" },
                        { key: "step-1", t: "2. Konfirmasi Donor" },
                        { key: "step-2", t: "3. Terverifikasi" },
                      ].map((step, idx) => {
                        const order: Record<string, number> = {
                          MENUNGGU_DONOR: 0,
                          MENUNGGU_PETUGAS: 1,
                          TERVERIFIKASI: 2,
                          DIBATALKAN: -1,
                        };
                        const cur = order[tracking.statusKonfirmasi] ?? 0;
                        const done = cur >= idx;
                        return (
                          <div
                            key={step.key}
                            className={`rounded-lg border px-2 py-1.5 text-center font-mono text-[9px] font-bold leading-tight ${
                              done
                                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                                : "border-slate-800 bg-slate-900 text-slate-500"
                            }`}
                          >
                            {step.t}
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-1 rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs text-slate-300">
                      <p>
                        <span className="text-slate-500">Jenis:</span>{" "}
                        {tracking.jenisDonasi === "BARANG" ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-cyan-300">
                            <PackageCheck className="h-3.5 w-3.5" /> Donasi Barang
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                            <Banknote className="h-3.5 w-3.5" /> Donasi Uang
                          </span>
                        )}
                      </p>
                      <p>
                        <span className="text-slate-500">Posko:</span>{" "}
                        {tracking.posko.namaPosko} — {tracking.posko.alamatLokasi}
                      </p>
                      <p>
                        <span className="text-slate-500">Diajukan:</span>{" "}
                        {fmtDate(tracking.tanggalTerima)}
                      </p>
                      {tracking.barang && (
                        <>
                          <p>
                            <span className="text-slate-500">Barang:</span>{" "}
                            {tracking.barang.jumlahBarang} {tracking.barang.satuan}{" "}
                            {tracking.barang.namaBarang}
                          </p>
                          {tracking.barang.kurir && (
                            <p>
                              <span className="text-slate-500">Pengiriman:</span>{" "}
                              {tracking.barang.kurir}
                              {tracking.barang.nomorResi
                                ? ` • Resi ${tracking.barang.nomorResi}`
                                : ""}
                              {tracking.barang.tanggalKirim
                                ? ` • ${fmtDate(tracking.barang.tanggalKirim)}`
                                : ""}
                            </p>
                          )}
                          <p>
                            <span className="text-slate-500">Kondisi:</span>{" "}
                            {tracking.barang.kondisiKelayakan.replace("_", " ")}
                          </p>
                        </>
                      )}
                      {tracking.uang && (
                        <>
                          <p>
                            <span className="text-slate-500">Nominal:</span>{" "}
                            <span className="font-mono font-bold text-amber-300">
                              Rp{tracking.uang.nominalUang.toLocaleString("id-ID")}
                            </span>
                          </p>
                          {tracking.rekening?.nomorRekening && (
                            <p>
                              <span className="text-slate-500">Rekening tujuan:</span>{" "}
                              {tracking.rekening.namaBank ?? "-"}{" "}
                              <span className="font-mono">{tracking.rekening.nomorRekening}</span>{" "}
                              a.n. {tracking.rekening.namaPemilikRekening ?? "-"}
                            </p>
                          )}
                          {tracking.uang.bankPengirim && (
                            <p>
                              <span className="text-slate-500">Transfer dari:</span>{" "}
                              {tracking.uang.bankPengirim} — {tracking.uang.namaPengirim}
                              {tracking.uang.nomorReferensi
                                ? ` • Ref ${tracking.uang.nomorReferensi}`
                                : ""}
                              {tracking.uang.tanggalTransfer
                                ? ` • ${fmtDate(tracking.uang.tanggalTransfer)}`
                                : ""}
                            </p>
                          )}
                          {tracking.uang.buktiTransfer && (
                            <a
                              href={tracking.uang.buktiTransfer}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1.5 flex w-fit items-center gap-2 rounded-xl border border-cyan-500/30 bg-slate-950/70 p-1.5 pr-3 transition hover:border-cyan-400"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={tracking.uang.buktiTransfer}
                                alt="Bukti transfer"
                                className="h-12 w-16 rounded-lg border border-slate-700 object-cover"
                              />
                              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                                Lihat Bukti Transfer
                              </span>
                            </a>
                          )}
                        </>
                      )}
                      {tracking.diverifikasiPada && (
                        <p className="flex items-center gap-1.5 text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Diverifikasi petugas: {fmtDate(tracking.diverifikasiPada)}
                          {tracking.catatanVerifikasi ? ` — ${tracking.catatanVerifikasi}` : ""}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </section>
            </FadeIn>

            {/* Form Donasi Publik */}
            {data && (
              <FadeIn delay={0.14}>
                <section
                  id="ajukan-donasi"
                  className="rounded-3xl border border-cyan-500/20 bg-slate-900/75 p-5 shadow-2xl backdrop-blur-xl"
                >
                  <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                    <Truck className="h-4 w-4 text-emerald-400" />
                    Ajukan Donasi ke Posko
                  </h2>
                  <p className="mb-4 mt-0.5 text-xs text-slate-400">
                    Pilih posko tujuan, jenis donasi, lalu kirim pengajuan. Untuk donasi uang,
                    nomor rekening tujuan akan ditampilkan setelah pengajuan dikirim; untuk donasi
                    barang, Anda mengonfirmasi kurir/resi setelah barang dikirim.
                  </p>
                  <PublicDonateFlow
                poskoOptions={data.shelters.map((s) => ({
                  id: s.id,
                  namaPosko: s.namaPosko,
                  alamatLokasi: s.alamatLokasi,
                  namaBank: s.namaBank,
                  nomorRekening: s.nomorRekening,
                  namaPemilikRekening: s.namaPemilikRekening,
                }))}
                catalog={data.catalog}
                cashDonationEnabled={data.features?.cashDonation !== false}
                initialPoskoId={data.shelters[0]?.id}
              />
                </section>
              </FadeIn>
            )}
          </div>
        </div>
          </>
        )}
      </main>

      <footer className="relative z-10 mt-6 border-t border-slate-800/80 py-6 text-center font-mono text-[11px] text-slate-500">
        POSKOLOG PUBLIC TRANSPARENCY PORTAL • Egi Julian • Ahmad Fawazi • Akmal Nursalim
      </footer>
    </div>
  );
}
