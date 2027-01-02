"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Banknote,
  CheckCircle2,
  ClipboardCopy,
  Copy,
  HeartHandshake,
  Image as ImageIcon,
  Landmark,
  Package,
  Send,
  ShieldCheck,
  Trash2,
  Truck,
  Upload,
  XCircle,
} from "lucide-react";
import { fileToCompressedDataUrl } from "@/lib/image-upload";
import { HoloSpinner } from "@/components/ui/holo-loader";

export interface DonatePoskoOption {
  id: string;
  namaPosko: string;
  alamatLokasi: string;
  namaBank?: string | null;
  nomorRekening?: string | null;
  namaPemilikRekening?: string | null;
}

export interface DonateCatalogItem {
  id: string;
  namaBarang: string;
  kategoriBarang: string;
  satuanDasar: string;
}

interface SubmittedInfo {
  receiptNo: string;
  statusKonfirmasi: string;
  jenisDonasi: "BARANG" | "UANG";
  nominalUang?: number;
  namaBarang?: string;
  jumlahBarang?: number;
  satuan?: string;
  poskoName?: string;
}

interface PublicDonateFlowProps {
  poskoOptions: DonatePoskoOption[];
  catalog: DonateCatalogItem[];
  cashDonationEnabled: boolean;
  initialPoskoId?: string;
  compact?: boolean;
  onSubmitted?: () => void;
}

const inputCls =
  "w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400";

const labelCls = "mb-1 block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400";

const todayStr = () => new Date().toISOString().slice(0, 10);

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          setCopied(false);
        }
      }}
      className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2 py-1 font-mono text-[10px] font-bold text-cyan-300 hover:border-cyan-300"
    >
      {copied ? <ClipboardCopy className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {copied ? "Tersalin" : "Salin"}
    </button>
  );
}

export function PublicDonateFlow({
  poskoOptions,
  catalog,
  cashDonationEnabled,
  initialPoskoId,
  compact = false,
  onSubmitted,
}: PublicDonateFlowProps) {
  const defaultPosko = useMemo(
    () => poskoOptions.find((p) => p.id === initialPoskoId) ?? poskoOptions[0],
    [poskoOptions, initialPoskoId]
  );

  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SubmittedInfo | null>(null);
  const [proofName, setProofName] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState({
    poskoId: defaultPosko?.id ?? "",
    jenisDonasi: "BARANG" as "BARANG" | "UANG",
    namaDonatur: "",
    nomorKontak: "",
    alamatAsal: "",
    catatanPenerimaan: "",
    // Barang
    barangLogistikId: catalog[0]?.id ?? "",
    jumlahBarang: 1,
    kurir: "",
    nomorResi: "",
    tanggalKirim: todayStr(),
    // Uang
    nominalUang: 250000,
    bankPengirim: "",
    namaPengirim: "",
    nomorReferensi: "",
    tanggalTransfer: todayStr(),
    buktiTransfer: "",
  });

  const selectedPosko = poskoOptions.find((p) => p.id === form.poskoId) ?? defaultPosko;
  const selectedCatalog = catalog.find((c) => c.id === form.barangLogistikId) ?? catalog[0];

  const resetAll = () => {
    setResult(null);
    setError("");
    setProofName("");
    setForm((f) => ({
      ...f,
      namaDonatur: "",
      nomorKontak: "",
      alamatAsal: "",
      catatanPenerimaan: "",
      jumlahBarang: 1,
      kurir: "",
      nomorResi: "",
      tanggalKirim: todayStr(),
      nominalUang: 250000,
      bankPengirim: "",
      namaPengirim: "",
      nomorReferensi: "",
      tanggalTransfer: todayStr(),
      buktiTransfer: "",
    }));
  };

  const handleProofFile = async (file: File | null | undefined) => {
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      setForm((f) => ({ ...f, buktiTransfer: dataUrl }));
      setProofName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses foto bukti transfer.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.poskoId) {
      setError("Pilih posko tujuan donasi.");
      return;
    }
    if (form.jenisDonasi === "BARANG") {
      if (!form.barangLogistikId) {
        setError("Pilih barang logistik yang akan didonasikan.");
        return;
      }
      if (form.kurir.trim().length < 2) {
        setError("Isi cara pengiriman / nama kurir (mis. antar sendiri, JNE, pick-up).");
        return;
      }
    } else {
      if (form.nominalUang < 10000) {
        setError("Nominal donasi minimal Rp10.000.");
        return;
      }
      if (form.bankPengirim.trim().length < 2 || form.namaPengirim.trim().length < 2) {
        setError("Isi bank / aplikasi pengirim dan nama pemilik rekening pengirim.");
        return;
      }
      if (!form.buktiTransfer) {
        setError("Unggah foto bukti transfer agar petugas dapat memverifikasi dana Anda.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload =
        form.jenisDonasi === "BARANG"
          ? {
              poskoId: form.poskoId,
              jenisDonasi: "BARANG",
              namaDonatur: form.namaDonatur,
              nomorKontak: form.nomorKontak,
              alamatAsal: form.alamatAsal,
              catatanPenerimaan: form.catatanPenerimaan,
              barangLogistikId: form.barangLogistikId,
              jumlahBarang: Number(form.jumlahBarang),
              kurir: form.kurir.trim(),
              nomorResi: form.nomorResi.trim() || undefined,
              tanggalKirim: form.tanggalKirim || undefined,
            }
          : {
              poskoId: form.poskoId,
              jenisDonasi: "UANG",
              namaDonatur: form.namaDonatur,
              nomorKontak: form.nomorKontak,
              alamatAsal: form.alamatAsal,
              catatanPenerimaan: form.catatanPenerimaan,
              nominalUang: Number(form.nominalUang),
              bankPengirim: form.bankPengirim.trim(),
              namaPengirim: form.namaPengirim.trim(),
              nomorReferensi: form.nomorReferensi.trim() || undefined,
              tanggalTransfer: form.tanggalTransfer || undefined,
              buktiTransfer: form.buktiTransfer,
            };

      const res = await fetch("/api/public/donate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const resData = await res.json().catch(() => null);
      if (!res.ok) {
        setError(resData?.message || "Gagal mengirim donasi. Silakan coba lagi.");
        return;
      }
      setResult({
        receiptNo: resData?.receiptNo || "-",
        statusKonfirmasi: resData?.statusKonfirmasi || "MENUNGGU_PETUGAS",
        jenisDonasi: form.jenisDonasi,
        nominalUang: form.jenisDonasi === "UANG" ? Number(form.nominalUang) : undefined,
        namaBarang: form.jenisDonasi === "BARANG" ? selectedCatalog?.namaBarang : undefined,
        jumlahBarang: form.jenisDonasi === "BARANG" ? Number(form.jumlahBarang) : undefined,
        satuan: form.jenisDonasi === "BARANG" ? selectedCatalog?.satuanDasar : undefined,
        poskoName: selectedPosko?.namaPosko,
      });
      onSubmitted?.();
    } catch {
      setError("Terjadi kesalahan koneksi. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  /* ------------------------------- Hasil terkirim ------------------------------- */
  if (result) {
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/10 shadow-[0_0_30px_rgba(52,211,153,0.25)]">
          <CheckCircle2 className="h-8 w-8 text-emerald-400" />
        </div>
        <div>
          <p className="text-base font-bold text-emerald-200">Donasi berhasil dikirim!</p>
          <p className="mt-1 text-xs text-slate-300">
            Nomor tanda terima:{" "}
            <strong className="font-mono text-white">{result.receiptNo}</strong>
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Simpan nomor ini untuk melacak status donasi Anda di portal publik.
          </p>
        </div>

        <div className="mx-auto max-w-sm space-y-1.5 rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-left text-xs text-slate-300">
          <p className="flex justify-between gap-3">
            <span className="text-slate-500">Jenis</span>
            <span className="font-semibold text-white">
              {result.jenisDonasi === "UANG" ? "Donasi Uang" : "Donasi Barang"}
            </span>
          </p>
          <p className="flex justify-between gap-3">
            <span className="text-slate-500">Posko</span>
            <span className="text-right font-semibold text-white">{result.poskoName ?? "-"}</span>
          </p>
          {result.jenisDonasi === "UANG" ? (
            <p className="flex justify-between gap-3">
              <span className="text-slate-500">Nominal</span>
              <span className="font-mono font-bold text-amber-300">
                Rp{(result.nominalUang ?? 0).toLocaleString("id-ID")}
              </span>
            </p>
          ) : (
            <p className="flex justify-between gap-3">
              <span className="text-slate-500">Barang</span>
              <span className="text-right font-semibold text-white">
                {result.jumlahBarang} {result.satuan} {result.namaBarang}
              </span>
            </p>
          )}
          <p className="flex items-center justify-between gap-3 pt-1">
            <span className="text-slate-500">Status</span>
            <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
              {result.statusKonfirmasi === "MENUNGGU_PETUGAS"
                ? "MENUNGGU VERIFIKASI PETUGAS"
                : "MENUNGGU KONFIRMASI"}
            </span>
          </p>
        </div>

        <p className="text-[11px] leading-relaxed text-slate-400">
          {result.jenisDonasi === "UANG"
            ? "Petugas posko akan mencocokkan mutasi rekening dengan foto bukti transfer yang Anda unggah, lalu memverifikasi dana masuk."
            : "Petugas posko akan memeriksa kondisi barang saat tiba, lalu memverifikasinya dan menambahkannya ke stok posko."}
        </p>

        <button
          type="button"
          onClick={resetAll}
          className="rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
        >
          Ajukan Donasi Lain
        </button>
      </div>
    );
  }

  /* ---------------------- Formulir tunggal (satu popup) ---------------------- */
  return (
    <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2 flex items-start gap-2 rounded-xl border border-cyan-500/25 bg-cyan-500/[0.07] px-3 py-2 text-[11px] text-slate-300">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
        <span>
          Semua data — termasuk detail pengiriman atau bukti transfer — diisi dalam{" "}
          <strong className="text-white">satu formulir</strong>. Cukup satu kali kirim, tanpa
          langkah berikutnya.
        </span>
      </div>

      <div className="sm:col-span-2">
        <label className={labelCls}>Posko Tujuan Donasi</label>
        <select
          required
          value={form.poskoId}
          onChange={(e) => setForm({ ...form, poskoId: e.target.value })}
          className={inputCls}
        >
          {poskoOptions.length === 0 && <option value="">Posko belum tersedia</option>}
          {poskoOptions.map((p) => (
            <option key={p.id} value={p.id}>
              {p.namaPosko} — {p.alamatLokasi}
            </option>
          ))}
        </select>
      </div>

      <div className="sm:col-span-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setForm({ ...form, jenisDonasi: "BARANG" })}
          className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition ${
            form.jenisDonasi === "BARANG"
              ? "border-cyan-400 bg-cyan-500/20 text-cyan-300"
              : "border-slate-700 text-slate-400 hover:border-slate-500"
          }`}
        >
          <Package className="h-4 w-4" />
          Donasi Barang
        </button>
        {cashDonationEnabled ? (
          <button
            type="button"
            onClick={() => setForm({ ...form, jenisDonasi: "UANG" })}
            className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition ${
              form.jenisDonasi === "UANG"
                ? "border-amber-400 bg-amber-500/20 text-amber-300"
                : "border-slate-700 text-slate-400 hover:border-slate-500"
            }`}
          >
            <Banknote className="h-4 w-4" />
            Donasi Uang
          </button>
        ) : (
          <div className="flex items-center justify-center rounded-xl border border-slate-800 bg-slate-950/50 px-2 text-[11px] text-slate-500">
            Donasi uang tidak aktif pada varian ini
          </div>
        )}
      </div>

      <input
        required
        placeholder="Nama Donatur / Komunitas / Instansi"
        value={form.namaDonatur}
        onChange={(e) => setForm({ ...form, namaDonatur: e.target.value })}
        className={inputCls}
      />
      <input
        required
        placeholder="No. WhatsApp / Telepon"
        value={form.nomorKontak}
        onChange={(e) => setForm({ ...form, nomorKontak: e.target.value })}
        className={inputCls}
      />
      <input
        required
        placeholder="Kota / Alamat Asal"
        value={form.alamatAsal}
        onChange={(e) => setForm({ ...form, alamatAsal: e.target.value })}
        className={`${inputCls} sm:col-span-2`}
      />

      {form.jenisDonasi === "BARANG" ? (
        <>
          <select
            required
            value={form.barangLogistikId}
            onChange={(e) => setForm({ ...form, barangLogistikId: e.target.value })}
            className={inputCls}
          >
            {catalog.length === 0 && <option value="">Katalog barang belum tersedia</option>}
            {catalog.map((c) => (
              <option key={c.id} value={c.id}>
                {c.namaBarang} ({c.kategoriBarang})
              </option>
            ))}
          </select>
          <div className="relative">
            <input
              type="number"
              required
              min={1}
              placeholder="Jumlah Barang"
              value={form.jumlahBarang}
              onChange={(e) => setForm({ ...form, jumlahBarang: Number(e.target.value) })}
              className={`${inputCls} pr-20`}
            />
            {selectedCatalog && (
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] text-slate-400">
                {selectedCatalog.satuanDasar}
              </span>
            )}
          </div>
          <textarea
            rows={2}
            placeholder="Rincian / catatan bantuan (opsional, mis. tiba Sabtu pagi)"
            value={form.catatanPenerimaan}
            onChange={(e) => setForm({ ...form, catatanPenerimaan: e.target.value })}
            className={`${inputCls} sm:col-span-2`}
          />
          {selectedPosko && (
            <div className="sm:col-span-2 flex items-start gap-2 rounded-xl border border-cyan-500/25 bg-cyan-500/5 px-3 py-2.5 text-xs text-slate-300">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
              <span>
                <strong className="text-white">Alamat penyerahan barang:</strong>{" "}
                {selectedPosko.alamatLokasi} ({selectedPosko.namaPosko}).
              </span>
            </div>
          )}

          <div className="sm:col-span-2 mt-1 border-t border-slate-800 pt-3">
            <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300">
              Data Pengiriman Barang
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelCls}>
                  Kurir / Ekspedisi / Cara Pengiriman <span className="text-rose-400">*</span>
                </label>
                <input
                  required
                  placeholder="mis. Antar sendiri, JNE, SiCepat, Pick-up pribadi"
                  value={form.kurir}
                  onChange={(e) => setForm({ ...form, kurir: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Nomor Resi (opsional)</label>
                <input
                  placeholder="Jika dikirim via ekspedisi"
                  value={form.nomorResi}
                  onChange={(e) => setForm({ ...form, nomorResi: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Tanggal Kirim</label>
                <input
                  type="date"
                  value={form.tanggalKirim}
                  onChange={(e) => setForm({ ...form, tanggalKirim: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="sm:col-span-2 space-y-2 rounded-2xl border border-amber-500/35 bg-slate-950/70 p-3.5">
            <p className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <Landmark className="h-4 w-4" />
              Rekening Tujuan Transfer
            </p>
            {selectedPosko && (selectedPosko.namaBank || selectedPosko.nomorRekening) ? (
              <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Bank
                  </span>
                  <span className="font-bold text-white">{selectedPosko.namaBank ?? "-"}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Nomor Rekening
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="font-mono font-bold tracking-wide text-amber-300">
                      {selectedPosko.nomorRekening ?? "-"}
                    </span>
                    {selectedPosko.nomorRekening && (
                      <CopyButton text={selectedPosko.nomorRekening} />
                    )}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Atas Nama
                  </span>
                  <span className="font-bold text-white">
                    {selectedPosko.namaPemilikRekening ?? "-"}
                  </span>
                </div>
              </div>
            ) : (
              <p className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs text-slate-400">
                Petugas belum mencantumkan nomor rekening posko ini. Silakan hubungi narahubung
                posko untuk informasi rekening tujuan.
              </p>
            )}
            <p className="text-[11px] leading-relaxed text-slate-400">
              Transfer sesuai nominal di bawah ke rekening tujuan, lalu unggah{" "}
              <strong className="text-amber-300">foto bukti transfer</strong> pada formulir ini.
            </p>
          </div>

          <div className="sm:col-span-2">
            <label className={labelCls}>
              Nominal Donasi (IDR) <span className="text-rose-400">*</span>
            </label>
            <input
              type="number"
              required
              min={10000}
              step={1}
              value={form.nominalUang}
              onChange={(e) => setForm({ ...form, nominalUang: Number(e.target.value) })}
              className={`${inputCls} font-mono`}
            />
          </div>

          <div className="sm:col-span-2 grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>
                Bank / Aplikasi Pengirim <span className="text-rose-400">*</span>
              </label>
              <input
                required
                placeholder="mis. BCA, BRI, BNI, DANA, OVO"
                value={form.bankPengirim}
                onChange={(e) => setForm({ ...form, bankPengirim: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>
                Nama Pemilik Rekening Pengirim <span className="text-rose-400">*</span>
              </label>
              <input
                required
                placeholder="Nama sesuai rekening pengirim"
                value={form.namaPengirim}
                onChange={(e) => setForm({ ...form, namaPengirim: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Nomor Referensi / Kode Transaksi (opsional)</label>
              <input
                placeholder="Tercantum di bukti transfer"
                value={form.nomorReferensi}
                onChange={(e) => setForm({ ...form, nomorReferensi: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Tanggal Transfer</label>
              <input
                type="date"
                value={form.tanggalTransfer}
                onChange={(e) => setForm({ ...form, tanggalTransfer: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          {/* Upload foto bukti transfer */}
          <div className="sm:col-span-2">
            <label className={labelCls}>
              Foto Bukti Transfer <span className="text-rose-400">*</span>
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer.files?.[0];
                handleProofFile(file);
              }}
              className={`relative rounded-2xl border border-dashed p-4 transition ${
                dragOver
                  ? "border-cyan-300 bg-cyan-500/15 shadow-[0_0_24px_rgba(56,189,248,0.25)]"
                  : form.buktiTransfer
                  ? "border-emerald-400/50 bg-emerald-500/[0.06]"
                  : "border-slate-600 bg-slate-950/60 hover:border-cyan-400/60"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  handleProofFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />

              {uploading ? (
                <div className="flex items-center justify-center gap-3 py-4">
                  <HoloSpinner size={28} />
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                    Mengompres foto...
                  </span>
                </div>
              ) : form.buktiTransfer ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="relative h-28 w-full overflow-hidden rounded-xl border border-slate-700 bg-slate-900 sm:w-44">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.buktiTransfer}
                      alt="Pratinjau bukti transfer"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      Foto bukti transfer siap dikirim
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
                      {proofName || "bukti-transfer.jpg"}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-300 hover:border-cyan-300"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                        Ganti Foto
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setForm((f) => ({ ...f, buktiTransfer: "" }));
                          setProofName("");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 hover:border-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full flex-col items-center justify-center gap-2 py-3 text-center"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/10 text-cyan-300 shadow-[0_0_18px_rgba(56,189,248,0.2)]">
                    <Upload className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-semibold text-slate-200">
                    Klik atau seret foto bukti transfer ke sini
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    JPG / PNG / WEBP • otomatis dikompres
                  </span>
                </button>
              )}
            </div>
          </div>

          <textarea
            rows={2}
            placeholder="Catatan / peruntukan dana (opsional)"
            value={form.catatanPenerimaan}
            onChange={(e) => setForm({ ...form, catatanPenerimaan: e.target.value })}
            className={`${inputCls} sm:col-span-2`}
          />
        </>
      )}

      {error && (
        <p className="sm:col-span-2 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}

      <button
        type="submit"
        disabled={submitting || uploading}
        className={`${compact ? "" : "sm:col-span-2"} flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60`}
      >
        {submitting ? (
          <>
            <HoloSpinner size={18} />
            Mengirim Donasi...
          </>
        ) : (
          <>
            {form.jenisDonasi === "UANG" ? (
              <HeartHandshake className="h-4 w-4" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {form.jenisDonasi === "UANG"
              ? "Kirim Donasi & Bukti Transfer"
              : "Kirim Donasi Barang"}
          </>
        )}
      </button>
    </form>
  );
}
