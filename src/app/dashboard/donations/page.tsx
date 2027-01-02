"use client";

import React, { useEffect, useState } from "react";
import {
  Plus,
  Wallet,
  Package,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  Banknote,
  ShieldCheck,
  AlertTriangle,
  Upload,
  Trash2,
  Image as ImageIcon,
} from "lucide-react";
import { useSpl } from "@/components/spl-provider";
import { FadeIn, GlassCard, StatusBadge } from "@/components/ui/motion-primitives";
import { HoloLoading, HoloScanBar, HoloSpinner, useHoloLoading } from "@/components/ui/holo-loader";
import { fileToCompressedDataUrl } from "@/lib/image-upload";

type DonationStatus = "MENUNGGU_DONOR" | "MENUNGGU_PETUGAS" | "TERVERIFIKASI" | "DIBATALKAN";

interface DonationRecord {
  id: string;
  nomorTandaTerima: string;
  tanggalTerima: string;
  jenisDonasi: "BARANG" | "UANG";
  catatanPenerimaan: string | null;
  statusKonfirmasi: DonationStatus;
  diverifikasiPada: string | null;
  catatanVerifikasi: string | null;
  donatur: { namaDonatur: string; jenisDonatur: string; nomorKontak?: string };
  petugas: { namaLengkap: string };
  posko: { namaPosko: string };
  barang?: {
    jumlahBarang: number;
    satuan: string;
    kondisiKelayakan: string;
    kurir?: string | null;
    nomorResi?: string | null;
    tanggalKirim?: string | null;
    barangLogistik: { namaBarang: string };
  };
  uang?: {
    nominalUang: number;
    caraPenyerahan: string;
    peruntukanDana: string;
    rekeningTujuan?: string | null;
    bankPengirim?: string | null;
    namaPengirim?: string | null;
    nomorReferensi?: string | null;
    tanggalTransfer?: string | null;
    buktiTransfer?: string | null;
  };
}

const ALUR_DONASI = [
  { status: "MENUNGGU_DONOR", label: "Diajukan" },
  { status: "MENUNGGU_PETUGAS", label: "Konfirmasi Donor" },
  { status: "TERVERIFIKASI", label: "Terverifikasi" },
] as const;

function AlurKonfirmasi({ status }: { status: DonationStatus }) {
  if (status === "DIBATALKAN") {
    return (
      <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-rose-300">
        <XCircle className="h-3 w-3" /> Dibatalkan
      </p>
    );
  }
  const cur = ALUR_DONASI.findIndex((s) => s.status === status);
  return (
    <div className="mt-2 flex items-center gap-1">
      {ALUR_DONASI.map((s, idx) => (
        <React.Fragment key={s.status}>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
              idx <= cur
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-slate-700/70 bg-slate-950/50 text-slate-400"
            }`}
          >
            {idx < cur ? <CheckCircle2 className="h-3 w-3" /> : null}
            {s.label}
          </span>
          {idx < ALUR_DONASI.length - 1 && (
            <span className={`h-px w-3 ${idx < cur ? "bg-emerald-300" : "bg-slate-700"}`} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

const fmtDateTime = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";

export default function DonationsPage() {
  const { config, user } = useSpl();
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [cashBalance, setCashBalance] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [shelters, setShelters] = useState<{ id: string; namaPosko: string }[]>([]);
  const [items, setItems] = useState<
    { id: string; namaBarang: string; satuanDasar: string; apakahMudahKedaluwarsa?: boolean }[]
  >([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [kondisiTerima, setKondisiTerima] = useState<Record<string, string>>({});
  const [proofUploading, setProofUploading] = useState(false);
  const [proofName, setProofName] = useState("");
  const proofInputRef = React.useRef<HTMLInputElement | null>(null);
  const { loading, refreshing, begin, end } = useHoloLoading();

  const cashEnabled = Boolean(config?.features.cashDonation);
  const expiryEnabled = Boolean(config?.features.expiryTracking);
  const canVerify = Boolean(
    user?.roles.some((r) => r === "PANITIA" || r === "CONTACT_PERSON")
  );

  const [form, setForm] = useState({
    poskoId: "",
    jenisDonasi: "BARANG" as "BARANG" | "UANG",
    namaDonatur: "",
    jenisDonatur: "INDIVIDU",
    nomorKontak: "",
    alamatAsal: "",
    barangLogistikId: "",
    jumlahBarang: 10,
    satuan: "Dus",
    kondisiKelayakan: "LAYAK",
    tanggalKedaluwarsa: "",
    nominalUang: 500000,
    caraPenyerahan: "Transfer Bank",
    peruntukanDana: "Pengadaan Logistik Darurat",
    buktiTransfer: "",
  });

  const handleProofFile = async (file: File | null | undefined) => {
    if (!file) return;
    setError("");
    setProofUploading(true);
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      setForm((p) => ({ ...p, buktiTransfer: dataUrl }));
      setProofName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses foto bukti transfer.");
    } finally {
      setProofUploading(false);
    }
  };

  const load = async () => {
    begin();
    try {
      const [dRes, sRes, iRes] = await Promise.all([
        fetch("/api/donations"),
        fetch("/api/shelters"),
        fetch("/api/items"),
      ]);
      if (dRes.ok) {
        const d = await dRes.json();
        setDonations(d.donations ?? []);
        setCashBalance(d.cashBalance ?? 0);
        setPendingCount(d.pendingPublicDonations ?? 0);
      }
      if (sRes.ok) {
        const s = (await sRes.json()).shelters ?? [];
        setShelters(s);
        if (s[0]?.id) setForm((p) => (p.poskoId ? p : { ...p, poskoId: s[0].id }));
      }
      if (iRes.ok) {
        const c = (await iRes.json()).catalog ?? [];
        setItems(c);
        if (c[0]?.id) {
          setForm((p) =>
            p.barangLogistikId ? p : { ...p, barangLogistikId: c[0].id, satuan: c[0].satuanDasar }
          );
        }
      }
    } finally {
      end();
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedItem = items.find((i) => i.id === form.barangLogistikId);
  const expiryRequired = expiryEnabled && Boolean(selectedItem?.apakahMudahKedaluwarsa);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const payload =
      form.jenisDonasi === "BARANG"
        ? {
            poskoId: form.poskoId,
            jenisDonasi: form.jenisDonasi,
            donatur: {
              namaDonatur: form.namaDonatur,
              jenisDonatur: form.jenisDonatur,
              nomorKontak: form.nomorKontak,
              alamatAsal: form.alamatAsal,
            },
            barangLogistikId: form.barangLogistikId,
            jumlahBarang: Number(form.jumlahBarang),
            satuan: form.satuan,
            kondisiKelayakan: form.kondisiKelayakan,
            tanggalKedaluwarsa: form.tanggalKedaluwarsa || undefined,
          }
        : {
            poskoId: form.poskoId,
            jenisDonasi: form.jenisDonasi,
            donatur: {
              namaDonatur: form.namaDonatur,
              jenisDonatur: form.jenisDonatur,
              nomorKontak: form.nomorKontak,
              alamatAsal: form.alamatAsal,
            },
            nominalUang: Number(form.nominalUang),
            caraPenyerahan: form.caraPenyerahan,
            peruntukanDana: form.peruntukanDana,
            ...(form.buktiTransfer ? { buktiTransfer: form.buktiTransfer } : {}),
          };
    const res = await fetch("/api/donations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setShowForm(false);
      setForm((p) => ({
        ...p,
        namaDonatur: "",
        nomorKontak: "",
        alamatAsal: "",
        tanggalKedaluwarsa: "",
        buktiTransfer: "",
      }));
      setProofName("");
      load();
      return;
    }
    const data = await res.json().catch(() => null);
    setError(data?.message || "Gagal mencatat penerimaan donasi.");
  };

  const verifyLayak = async (id: string) => {
    setError("");
    setVerifyingId(id);
    try {
      const res = await fetch("/api/donations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, kondisiKelayakan: "LAYAK" }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.message || "Gagal memverifikasi donasi.");
        return;
      }
      load();
    } finally {
      setVerifyingId(null);
    }
  };

  // Verifikasi pengajuan donasi publik yang sudah dikonfirmasi donatur
  const verifyPublicDonation = async (
    id: string,
    aksi: "TERIMA" | "TOLAK",
    jenisDonasi: "BARANG" | "UANG"
  ) => {
    setError("");
    setVerifyingId(id);
    try {
      const res = await fetch("/api/donations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          aksi,
          ...(aksi === "TERIMA" && jenisDonasi === "BARANG"
            ? { kondisiKelayakan: kondisiTerima[id] ?? "LAYAK" }
            : {}),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.message || "Gagal memverifikasi donasi publik.");
        return;
      }
      load();
    } finally {
      setVerifyingId(null);
    }
  };

  const pendingDonations = donations.filter((d) => d.statusKonfirmasi === "MENUNGGU_PETUGAS");
  const otherDonations = donations.filter((d) => d.statusKonfirmasi !== "MENUNGGU_PETUGAS");

  const renderDonationCard = (d: DonationRecord) => (
    <GlassCard key={d.id} className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className={`rounded-xl p-2.5 ${
              d.jenisDonasi === "UANG" ? "bg-amber-500/10 text-amber-400" : "bg-emerald-500/10 text-emerald-400"
            }`}
          >
            {d.jenisDonasi === "UANG" ? (
              <Wallet className="h-5 w-5" />
            ) : (
              <Package className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-100">
              {d.donatur.namaDonatur}{" "}
              <span className="font-mono text-xs font-normal text-slate-400">
                ({d.nomorTandaTerima})
              </span>
            </p>
            <p className="text-xs text-slate-400">
              {d.posko.namaPosko} • Dicatat oleh {d.petugas.namaLengkap}
            </p>
            {d.catatanPenerimaan && (
              <p className="mt-0.5 text-[11px] text-slate-400">{d.catatanPenerimaan}</p>
            )}
            <AlurKonfirmasi status={d.statusKonfirmasi} />
          </div>
        </div>

        <div className="flex items-center gap-3 text-right">
          {d.jenisDonasi === "BARANG" && d.barang ? (
            <div>
              <p className="text-sm font-bold text-slate-100">
                +{d.barang.jumlahBarang} {d.barang.satuan} {d.barang.barangLogistik.namaBarang}
              </p>
              <StatusBadge
                label={d.barang.kondisiKelayakan.replace("_", " ")}
                tone={
                  d.barang.kondisiKelayakan === "LAYAK"
                    ? "emerald"
                    : d.barang.kondisiKelayakan === "PERLU_SORTIR"
                    ? "amber"
                    : "rose"
                }
              />
            </div>
          ) : d.uang ? (
            <div>
              <p className="text-sm font-bold text-amber-300">
                Rp{d.uang.nominalUang.toLocaleString("id-ID")}
              </p>
              <StatusBadge label={d.uang.caraPenyerahan} tone="amber" />
            </div>
          ) : null}
          {d.jenisDonasi === "BARANG" &&
            d.barang &&
            d.barang.kondisiKelayakan !== "LAYAK" &&
            d.statusKonfirmasi === "TERVERIFIKASI" &&
            canVerify && (
              <button
                onClick={() => verifyLayak(d.id)}
                disabled={verifyingId === d.id}
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-60"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {verifyingId === d.id ? "Memproses..." : "Verifikasi LAYAK (+Stok)"}
              </button>
            )}
        </div>
      </div>

      {/* Detail konfirmasi donatur publik (barang / uang) */}
      {d.statusKonfirmasi !== "MENUNGGU_DONOR" && (
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-[11px] text-slate-300">
          {d.jenisDonasi === "BARANG" && d.barang && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-200">
                <Truck className="h-3.5 w-3.5 text-cyan-400" />
                {d.barang.kurir || "Belum ada data kurir"}
              </span>
              {d.barang.nomorResi && (
                <span>
                  Resi: <strong className="font-mono">{d.barang.nomorResi}</strong>
                </span>
              )}
              {d.barang.tanggalKirim && <span>Dikirim: {fmtDateTime(d.barang.tanggalKirim)}</span>}
            </div>
          )}
          {d.jenisDonasi === "UANG" && d.uang && (
            <div className="space-y-1">
              {d.uang.rekeningTujuan && <p>Rekening tujuan: {d.uang.rekeningTujuan}</p>}
              {d.uang.bankPengirim ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-200">
                    <Banknote className="h-3.5 w-3.5 text-amber-400" />
                    {d.uang.bankPengirim} a.n. {d.uang.namaPengirim}
                  </span>
                  {d.uang.nomorReferensi && (
                    <span>
                      Ref: <strong className="font-mono">{d.uang.nomorReferensi}</strong>
                    </span>
                  )}
                  {d.uang.tanggalTransfer && (
                    <span>Transfer: {fmtDateTime(d.uang.tanggalTransfer)}</span>
                  )}
                </div>
              ) : (
                <p className="flex items-center gap-1 text-slate-400">
                  <Clock className="h-3.5 w-3.5" /> Donatur belum mengisi detail transfer.
                </p>
              )}
              {d.uang.buktiTransfer && (
                <div className="mt-2 flex items-center gap-3 rounded-xl border border-cyan-500/25 bg-slate-950/60 p-2">
                  <a
                    href={d.uang.buktiTransfer}
                    target="_blank"
                    rel="noreferrer"
                    className="group relative block h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-cyan-500/30 bg-slate-900"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={d.uang.buktiTransfer}
                      alt="Bukti transfer"
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  </a>
                  <div>
                    <p className="flex items-center gap-1 font-semibold text-cyan-300">
                      <ImageIcon className="h-3.5 w-3.5" /> Bukti Transfer Terlampir
                    </p>
                    <a
                      href={d.uang.buktiTransfer}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] text-cyan-400 underline hover:text-cyan-300"
                    >
                      Lihat foto ukuran penuh
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}
          {d.diverifikasiPada && (
            <p className="mt-2 flex items-center gap-1.5 text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Diverifikasi {fmtDateTime(d.diverifikasiPada)}
              {d.catatanVerifikasi ? ` — ${d.catatanVerifikasi}` : ""}
            </p>
          )}
          {d.statusKonfirmasi === "DIBATALKAN" && d.catatanVerifikasi && (
            <p className="mt-2 text-rose-400">{d.catatanVerifikasi}</p>
          )}
        </div>
      )}

      {/* Panel tindak lanjut untuk pengajuan publik yang menunggu verifikasi petugas */}
      {d.statusKonfirmasi === "MENUNGGU_PETUGAS" && canVerify && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-amber-200">
            <AlertTriangle className="h-3.5 w-3.5" />
            {d.jenisDonasi === "BARANG"
              ? "Periksa barang saat tiba di posko, lalu verifikasi kondisi & terima ke stok."
              : "Cocokkan mutasi rekening posko, lalu verifikasi dana masuk ke saldo."}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {d.jenisDonasi === "BARANG" && (
              <select
                value={kondisiTerima[d.id] ?? "LAYAK"}
                onChange={(e) =>
                  setKondisiTerima((p) => ({ ...p, [d.id]: e.target.value }))
                }
                className="rounded-lg border border-slate-700/70 bg-slate-950/70 px-2.5 py-1.5 text-xs"
              >
                <option value="LAYAK">Kondisi: Layak (masuk stok)</option>
                <option value="PERLU_SORTIR">Kondisi: Perlu Sortir</option>
                <option value="RUSAK">Kondisi: Rusak</option>
              </select>
            )}
            <button
              onClick={() => verifyPublicDonation(d.id, "TERIMA", d.jenisDonasi)}
              disabled={verifyingId === d.id}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {verifyingId === d.id
                ? "Memproses..."
                : d.jenisDonasi === "BARANG"
                ? "Terima Barang & Verifikasi"
                : "Konfirmasi Dana Masuk"}
            </button>
            <button
              onClick={() => verifyPublicDonation(d.id, "TOLAK", d.jenisDonasi)}
              disabled={verifyingId === d.id}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-slate-950/70 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/15 disabled:opacity-60"
            >
              <XCircle className="h-3.5 w-3.5" />
              Tolak / Batalkan
            </button>
          </div>
        </div>
      )}
    </GlassCard>
  );

  return (
    <div className="space-y-6">
      <FadeIn className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Penerimaan Donasi</h1>
          <p className="text-sm text-slate-400">
            Pencatatan donasi barang (otomatis masuk stok)
            {cashEnabled ? " dan donasi uang untuk pengadaan (FR-DON-01..02)." : " (FR-DON-01)."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {pendingCount > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-200">
              <Clock className="h-4 w-4 text-amber-400" />
              {pendingCount} pengajuan publik menunggu verifikasi
            </div>
          )}
          {cashEnabled && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-200">
              <Wallet className="h-4 w-4 text-amber-400" />
              Saldo Dana: Rp{cashBalance.toLocaleString("id-ID")}
            </div>
          )}
          <button
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Catat Donasi
          </button>
        </div>
      </FadeIn>

      <HoloScanBar active={refreshing} label="MENYINKRONKAN DONASI" />

      {loading ? (
        <HoloLoading
          variant="list"
          count={5}
          label="MEMUAT DATA DONASI"
          sublabel="Mengambil riwayat penerimaan donasi dan pengajuan publik"
        />
      ) : (
        <>
      {error && !showForm && <p className="text-xs text-rose-400">{error}</p>}

      {showForm && (
        <FadeIn>
          <GlassCard hover={false}>
            <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-3">
              <select
                value={form.poskoId}
                onChange={(e) => setForm({ ...form, poskoId: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              >
                {shelters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.namaPosko}
                  </option>
                ))}
              </select>

              <select
                value={form.jenisDonasi}
                onChange={(e) =>
                  setForm({ ...form, jenisDonasi: e.target.value as "BARANG" | "UANG" })
                }
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              >
                <option value="BARANG">Donasi Barang</option>
                {cashEnabled && <option value="UANG">Donasi Uang</option>}
              </select>

              <input
                required
                placeholder="Nama Donatur"
                value={form.namaDonatur}
                onChange={(e) => setForm({ ...form, namaDonatur: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <select
                value={form.jenisDonatur}
                onChange={(e) => setForm({ ...form, jenisDonatur: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              >
                <option value="INDIVIDU">Individu</option>
                <option value="KOMUNITAS">Komunitas</option>
                <option value="LEMBAGA_USAHA">Lembaga / Perusahaan</option>
                <option value="PEMERINTAH">Pemerintah</option>
              </select>
              <input
                required
                placeholder="Nomor Kontak Donatur"
                value={form.nomorKontak}
                onChange={(e) => setForm({ ...form, nomorKontak: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Alamat Asal"
                value={form.alamatAsal}
                onChange={(e) => setForm({ ...form, alamatAsal: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />

              {form.jenisDonasi === "BARANG" ? (
                <>
                  <select
                    value={form.barangLogistikId}
                    onChange={(e) => {
                      const selected = items.find((i) => i.id === e.target.value);
                      setForm({
                        ...form,
                        barangLogistikId: e.target.value,
                        ...(selected ? { satuan: selected.satuanDasar } : {}),
                      });
                    }}
                    className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                  >
                    {items.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.namaBarang}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    placeholder="Jumlah"
                    value={form.jumlahBarang}
                    onChange={(e) => setForm({ ...form, jumlahBarang: Number(e.target.value) })}
                    className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Satuan"
                    value={form.satuan}
                    onChange={(e) => setForm({ ...form, satuan: e.target.value })}
                    className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                  />
                  {expiryEnabled && (
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-medium text-slate-400">
                        Tanggal Kedaluwarsa {expiryRequired ? "(wajib untuk barang mudah kedaluwarsa)" : "(opsional)"}
                      </label>
                      <input
                        type="date"
                        required={expiryRequired}
                        value={form.tanggalKedaluwarsa}
                        onChange={(e) => setForm({ ...form, tanggalKedaluwarsa: e.target.value })}
                        className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                      />
                    </div>
                  )}
                  <select
                    value={form.kondisiKelayakan}
                    onChange={(e) => setForm({ ...form, kondisiKelayakan: e.target.value })}
                    className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                  >
                    <option value="LAYAK">Kondisi: Layak (masuk stok)</option>
                    <option value="PERLU_SORTIR">Kondisi: Perlu Sortir</option>
                    <option value="RUSAK">Kondisi: Rusak</option>
                  </select>
                </>
              ) : (
                <>
                  <input
                    type="number"
                    min={1000}
                    placeholder="Nominal (IDR)"
                    value={form.nominalUang}
                    onChange={(e) => setForm({ ...form, nominalUang: Number(e.target.value) })}
                    className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Cara Penyerahan"
                    value={form.caraPenyerahan}
                    onChange={(e) => setForm({ ...form, caraPenyerahan: e.target.value })}
                    className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Peruntukan Dana"
                    value={form.peruntukanDana}
                    onChange={(e) => setForm({ ...form, peruntukanDana: e.target.value })}
                    className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                  />
                  <div className="sm:col-span-3">
                    <label className="mb-1 block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Foto Bukti Transfer (opsional)
                    </label>
                    <input
                      ref={proofInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => {
                        handleProofFile(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                    {proofUploading ? (
                      <div className="flex items-center gap-2 rounded-xl border border-cyan-500/25 bg-slate-950/60 px-3 py-2.5 text-xs text-cyan-300">
                        <HoloSpinner size={18} />
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
                          Mengompres foto...
                        </span>
                      </div>
                    ) : form.buktiTransfer ? (
                      <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-2">
                        <a
                          href={form.buktiTransfer}
                          target="_blank"
                          rel="noreferrer"
                          className="block h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-900"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={form.buktiTransfer}
                            alt="Pratinjau bukti transfer"
                            className="h-full w-full object-cover"
                          />
                        </a>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-mono text-[10px] text-slate-300">
                            {proofName || "bukti-transfer.jpg"}
                          </p>
                          <div className="mt-1 flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => proofInputRef.current?.click()}
                              className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2 py-1 text-[10px] font-semibold text-cyan-300"
                            >
                              <ImageIcon className="h-3 w-3" /> Ganti
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setForm((p) => ({ ...p, buktiTransfer: "" }));
                                setProofName("");
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-[10px] font-semibold text-rose-300"
                            >
                              <Trash2 className="h-3 w-3" /> Hapus
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => proofInputRef.current?.click()}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-600 bg-slate-950/60 px-3 py-2.5 text-xs text-slate-400 transition hover:border-cyan-400/60 hover:text-cyan-300"
                      >
                        <Upload className="h-4 w-4" />
                        Unggah foto bukti transfer (JPG / PNG / WEBP)
                      </button>
                    )}
                  </div>
                </>
              )}

              {error && <p className="sm:col-span-3 text-xs text-rose-400">{error}</p>}
              <button
                type="submit"
                className="sm:col-span-3 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Simpan Penerimaan Donasi
              </button>
            </form>
          </GlassCard>
        </FadeIn>
      )}

      {/* Pengajuan publik yang menunggu verifikasi petugas */}
      {pendingDonations.length > 0 && (
        <FadeIn delay={0.05} className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-100">
              Pengajuan Donasi Publik Menunggu Verifikasi
            </h2>
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
              {pendingDonations.length}
            </span>
          </div>
          {pendingDonations.map(renderDonationCard)}
        </FadeIn>
      )}

      <FadeIn delay={0.08} className="space-y-3">
        {pendingDonations.length > 0 && (
          <h2 className="text-sm font-bold text-slate-100">Riwayat Donasi</h2>
        )}
        {otherDonations.map(renderDonationCard)}
        {donations.length === 0 && (
          <p className="text-sm text-slate-400">Belum ada donasi yang tercatat.</p>
        )}
      </FadeIn>
        </>
      )}
    </div>
  );
}

