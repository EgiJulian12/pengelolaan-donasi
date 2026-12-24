"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  ClipboardCopy,
  Copy,
  HeartHandshake,
  Landmark,
  Package,
  Send,
  Truck,
  XCircle,
} from "lucide-react";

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
  jenisDonasi: "BARANG" | "UANG";
  nominalUang?: number;
  namaBarang?: string;
  jumlahBarang?: number;
  satuan?: string;
  rekening?: {
    namaBank: string | null;
    nomorRekening: string | null;
    namaPemilikRekening: string | null;
    ringkasan: string | null;
  };
}

interface PublicDonateFlowProps {
  poskoOptions: DonatePoskoOption[];
  catalog: DonateCatalogItem[];
  cashDonationEnabled: boolean;
  initialPoskoId?: string;
  compact?: boolean;
  onSubmitted?: () => void;
}

type Phase = "FORM" | "AWAITING_DONOR" | "CONFIRM" | "CONFIRMED" | "CANCELLED";

const inputCls =
  "w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400";

const labelCls = "mb-1 block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400";

function CopyButton({ text, dark = true }: { text: string; dark?: boolean }) {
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
      className={
        dark
          ? "inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2 py-1 font-mono text-[10px] font-bold text-cyan-300 hover:border-cyan-300"
          : "inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[10px] font-bold text-slate-700 hover:bg-slate-50"
      }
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

  const [phase, setPhase] = useState<Phase>("FORM");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState<SubmittedInfo | null>(null);

  const [form, setForm] = useState({
    poskoId: defaultPosko?.id ?? "",
    jenisDonasi: "BARANG" as "BARANG" | "UANG",
    namaDonatur: "",
    nomorKontak: "",
    alamatAsal: "",
    barangLogistikId: catalog[0]?.id ?? "",
    jumlahBarang: 1,
    nominalUang: 250000,
    catatanPenerimaan: "",
  });

  // Form konfirmasi donatur (barang / uang)
  const [confirmForm, setConfirmForm] = useState({
    kurir: "",
    nomorResi: "",
    tanggalKirim: new Date().toISOString().slice(0, 10),
    bankPengirim: "",
    namaPengirim: "",
    nomorReferensi: "",
    tanggalTransfer: new Date().toISOString().slice(0, 10),
  });

  const selectedPosko = poskoOptions.find((p) => p.id === form.poskoId) ?? defaultPosko;
  const selectedCatalog = catalog.find((c) => c.id === form.barangLogistikId) ?? catalog[0];

  const resetAll = () => {
    setPhase("FORM");
    setSubmitted(null);
    setError("");
    setForm((f) => ({
      ...f,
      namaDonatur: "",
      nomorKontak: "",
      alamatAsal: "",
      catatanPenerimaan: "",
      jumlahBarang: 1,
      nominalUang: 250000,
    }));
    setConfirmForm((f) => ({
      ...f,
      kurir: "",
      nomorResi: "",
      bankPengirim: "",
      namaPengirim: "",
      nomorReferensi: "",
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.poskoId) {
      setError("Pilih posko tujuan donasi.");
      return;
    }
    if (form.jenisDonasi === "BARANG" && !form.barangLogistikId) {
      setError("Pilih barang logistik yang akan didonasikan.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/public/donate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          poskoId: form.poskoId,
          jenisDonasi: form.jenisDonasi,
          namaDonatur: form.namaDonatur,
          nomorKontak: form.nomorKontak,
          alamatAsal: form.alamatAsal,
          catatanPenerimaan: form.catatanPenerimaan,
          ...(form.jenisDonasi === "BARANG"
            ? {
                barangLogistikId: form.barangLogistikId,
                jumlahBarang: Number(form.jumlahBarang),
              }
            : { nominalUang: Number(form.nominalUang) }),
        }),
      });
      const resData = await res.json().catch(() => null);
      if (!res.ok) {
        setError(resData?.message || "Gagal mengirim pengajuan donasi.");
        return;
      }
      setSubmitted({
        receiptNo: resData?.receiptNo || "-",
        jenisDonasi: form.jenisDonasi,
        nominalUang: form.jenisDonasi === "UANG" ? Number(form.nominalUang) : undefined,
        namaBarang:
          form.jenisDonasi === "BARANG" ? selectedCatalog?.namaBarang : undefined,
        jumlahBarang: form.jenisDonasi === "BARANG" ? Number(form.jumlahBarang) : undefined,
        satuan: form.jenisDonasi === "BARANG" ? selectedCatalog?.satuanDasar : undefined,
        rekening: resData?.rekening,
      });
      setPhase("AWAITING_DONOR");
      onSubmitted?.();
    } catch {
      setError("Terjadi kesalahan koneksi. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitted) return;
    setError("");
    setSubmitting(true);
    try {
      const payload =
        submitted.jenisDonasi === "BARANG"
          ? {
              receiptNo: submitted.receiptNo,
              action: "KONFIRMASI",
              kurir: confirmForm.kurir,
              nomorResi: confirmForm.nomorResi,
              tanggalKirim: confirmForm.tanggalKirim || undefined,
            }
          : {
              receiptNo: submitted.receiptNo,
              action: "KONFIRMASI",
              bankPengirim: confirmForm.bankPengirim,
              namaPengirim: confirmForm.namaPengirim,
              nomorReferensi: confirmForm.nomorReferensi,
              tanggalTransfer: confirmForm.tanggalTransfer || undefined,
            };
      const res = await fetch("/api/public/donate", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const resData = await res.json().catch(() => null);
      if (!res.ok) {
        setError(resData?.message || "Gagal mengonfirmasi donasi.");
        return;
      }
      setPhase("CONFIRMED");
    } catch {
      setError("Terjadi kesalahan koneksi. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!submitted) return;
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/public/donate", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiptNo: submitted.receiptNo, action: "BATAL" }),
      });
      if (!res.ok) {
        const resData = await res.json().catch(() => null);
        setError(resData?.message || "Gagal membatalkan pengajuan.");
        return;
      }
      setPhase("CANCELLED");
    } catch {
      setError("Terjadi kesalahan koneksi.");
    } finally {
      setSubmitting(false);
    }
  };

  /* ----------------------------- Fase: Form pengajuan ----------------------------- */
  if (phase === "FORM") {
    return (
      <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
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
              required
              rows={2}
              placeholder="Rincian / catatan bantuan (mis. tiba Sabtu pagi, dibawa pick-up)"
              value={form.catatanPenerimaan}
              onChange={(e) => setForm({ ...form, catatanPenerimaan: e.target.value })}
              className={`${inputCls} sm:col-span-2`}
            />
            {selectedPosko && (
              <div className="sm:col-span-2 flex items-start gap-2 rounded-xl border border-cyan-500/25 bg-cyan-500/5 px-3 py-2.5 text-xs text-slate-300">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                <span>
                  <strong className="text-white">Alamat penyerahan barang:</strong>{" "}
                  {selectedPosko.alamatLokasi} ({selectedPosko.namaPosko}). Setelah mengirim
                  barang, jangan lupa konfirmasi nomor resi / kurir agar petugas memverifikasi.
                </span>
              </div>
            )}
          </>
        ) : (
          <>
            <input
              type="number"
              required
              min={10000}
              step={1}
              placeholder="Nominal Donasi (IDR)"
              value={form.nominalUang}
              onChange={(e) => setForm({ ...form, nominalUang: Number(e.target.value) })}
              className={`${inputCls} font-mono sm:col-span-2`}
            />
            <div className="sm:col-span-2 flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/5 px-3 py-2.5 text-xs text-slate-300">
              <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              {selectedPosko && (selectedPosko.namaBank || selectedPosko.nomorRekening) ? (
                <span>
                  <strong className="text-white">Rekening tujuan transfer:</strong>{" "}
                  {selectedPosko.namaBank ?? "-"}{" "}
                  <span className="font-mono font-bold text-amber-300">
                    {selectedPosko.nomorRekening ?? "-"}
                  </span>{" "}
                  a.n. {selectedPosko.namaPemilikRekening ?? "-"}. Rekening lengkap juga
                  ditampilkan setelah Anda mengirim pengajuan.
                </span>
              ) : (
                <span>
                  Rekening tujuan untuk posko ini belum diatur petugas. Anda tetap bisa mengirim
                  pengajuan, lalu konfirmasi ke narahubung posko.
                </span>
              )}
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
          <p className="sm:col-span-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={`${compact ? "" : "sm:col-span-2"} flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60`}
        >
          <Send className="h-4 w-4" />
          {submitting ? "Mengirim..." : "Kirim Pengajuan Donasi"}
        </button>
      </form>
    );
  }

  if (!submitted) return null;

  /* ------------------ Fase: Menunggu donor kirim barang / transfer ------------------ */
  if (phase === "AWAITING_DONOR") {
    const rek = submitted.rekening;
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <p className="text-sm font-bold text-emerald-200">
              Pengajuan donasi berhasil dibuat!
            </p>
          </div>
          <p className="mt-1 text-xs text-slate-300">
            Nomor tanda terima Anda:{" "}
            <strong className="font-mono text-white">{submitted.receiptNo}</strong>
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Simpan nomor ini untuk melacak status donasi Anda.
          </p>
        </div>

        <ol className="grid gap-2 sm:grid-cols-3">
          {[
            { n: 1, t: "Ajukan donasi", done: true },
            { n: 2, t: "Kirim barang / transfer dana", done: false },
            { n: 3, t: "Petugas verifikasi", done: false },
          ].map((s) => (
            <li
              key={s.n}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[11px] font-semibold ${
                s.done
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : "border-slate-700 bg-slate-950/60 text-slate-400"
              }`}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-current font-mono text-[10px]">
                {s.n}
              </span>
              {s.t}
            </li>
          ))}
        </ol>

        {submitted.jenisDonasi === "UANG" ? (
          <div className="space-y-2.5 rounded-2xl border border-amber-500/35 bg-slate-950/70 p-4">
            <p className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <Landmark className="h-4 w-4" />
              Rekening Tujuan Transfer
            </p>
            {rek?.nomorRekening || selectedPosko?.nomorRekening ? (
              <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
                {[
                  { label: "Bank", value: rek?.namaBank ?? selectedPosko?.namaBank ?? "-" },
                  {
                    label: "Nomor Rekening",
                    value: rek?.nomorRekening ?? selectedPosko?.nomorRekening ?? "-",
                    mono: true,
                    copy: true,
                  },
                  {
                    label: "Atas Nama",
                    value: rek?.namaPemilikRekening ?? selectedPosko?.namaPemilikRekening ?? "-",
                  },
                  {
                    label: "Nominal Transfer",
                    value: `Rp${(submitted.nominalUang ?? 0).toLocaleString("id-ID")}`,
                    mono: true,
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2 last:border-b-0 last:pb-0"
                  >
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                      {row.label}
                    </span>
                    <span className="flex items-center gap-2">
                      <span
                        className={`text-sm font-bold text-white ${
                          row.mono ? "font-mono tracking-wide" : ""
                        }`}
                      >
                        {row.value}
                      </span>
                      {row.copy && row.value !== "-" && <CopyButton text={row.value} />}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs text-slate-400">
                Petugas belum mencantumkan nomor rekening posko ini. Silakan hubungi narahubung
                posko untuk informasi rekening tujuan.
              </p>
            )}
            <p className="text-[11px] leading-relaxed text-slate-400">
              Transfer sesuai nominal di atas, lalu tekan{" "}
              <strong className="text-amber-300">Konfirmasi Transfer</strong> dengan data bank
              pengirim & nama pemilik rekening agar petugas dapat mencocokkan mutasi rekening.
            </p>
          </div>
        ) : (
          <div className="space-y-2 rounded-2xl border border-cyan-500/35 bg-slate-950/70 p-4">
            <p className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              <Truck className="h-4 w-4" />
              Pengiriman Barang ke Posko
            </p>
            <p className="text-sm text-slate-200">
              {submitted.namaBarang} —{" "}
              <span className="font-mono font-bold text-cyan-300">
                {submitted.jumlahBarang} {submitted.satuan}
              </span>
            </p>
            {selectedPosko && (
              <p className="text-xs text-slate-400">
                Antar / kirim ke: <strong className="text-slate-200">{selectedPosko.namaPosko}</strong>{" "}
                — {selectedPosko.alamatLokasi}
              </p>
            )}
            <p className="text-[11px] leading-relaxed text-slate-400">
              Setelah barang dikirim atau diantar, tekan{" "}
              <strong className="text-cyan-300">Konfirmasi Pengiriman</strong> dan isi nama kurir /
              ekspedisi (atau &quot;Antar sendiri&quot;) beserta nomor resi bila ada. Petugas posko
              akan memeriksa barang dan memverifikasinya.
            </p>
          </div>
        )}

        {error && (
          <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setError("");
              setPhase("CONFIRM");
            }}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            <HeartHandshake className="h-4 w-4" />
            {submitted.jenisDonasi === "UANG"
              ? "Saya Sudah Transfer — Konfirmasi"
              : "Saya Sudah Mengirim — Konfirmasi"}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            disabled={submitting}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-400 transition hover:border-rose-500/60 hover:text-rose-300 disabled:opacity-60"
          >
            <XCircle className="h-4 w-4" />
            Batalkan Pengajuan
          </button>
        </div>
      </div>
    );
  }

  /* ------------------------ Fase: Form konfirmasi dari donor ----------------------- */
  if (phase === "CONFIRM") {
    return (
      <form onSubmit={handleConfirm} className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <ArrowRight className="h-4 w-4 text-emerald-400" />
          Konfirmasi untuk tanda terima{" "}
          <strong className="font-mono text-white">{submitted.receiptNo}</strong>
        </div>

        {submitted.jenisDonasi === "BARANG" ? (
          <>
            <div>
              <label className={labelCls}>Kurir / Ekspedisi / Cara Pengiriman</label>
              <input
                required
                placeholder="mis. JNE, SiCepat, Pick-up pribadi, Antar sendiri"
                value={confirmForm.kurir}
                onChange={(e) => setConfirmForm({ ...confirmForm, kurir: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Nomor Resi (opsional)</label>
                <input
                  placeholder="Jika dikirim via ekspedisi"
                  value={confirmForm.nomorResi}
                  onChange={(e) => setConfirmForm({ ...confirmForm, nomorResi: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Tanggal Kirim</label>
                <input
                  type="date"
                  value={confirmForm.tanggalKirim}
                  onChange={(e) =>
                    setConfirmForm({ ...confirmForm, tanggalKirim: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Bank / Aplikasi Pengirim</label>
                <input
                  required
                  placeholder="mis. BCA, BRI, BNI, DANA, OVO"
                  value={confirmForm.bankPengirim}
                  onChange={(e) =>
                    setConfirmForm({ ...confirmForm, bankPengirim: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Nama Pemilik Rekening Pengirim</label>
                <input
                  required
                  placeholder="Nama sesuai rekening pengirim"
                  value={confirmForm.namaPengirim}
                  onChange={(e) =>
                    setConfirmForm({ ...confirmForm, namaPengirim: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Nomor Referensi / Kode Transaksi (opsional)</label>
                <input
                  placeholder="Tercecant di bukti transfer"
                  value={confirmForm.nomorReferensi}
                  onChange={(e) =>
                    setConfirmForm({ ...confirmForm, nomorReferensi: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Tanggal Transfer</label>
                <input
                  type="date"
                  value={confirmForm.tanggalTransfer}
                  onChange={(e) =>
                    setConfirmForm({ ...confirmForm, tanggalTransfer: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
            </div>
          </>
        )}

        {error && (
          <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Mengirim..." : "Kirim Konfirmasi ke Petugas"}
          </button>
          <button
            type="button"
            onClick={() => {
              setError("");
              setPhase("AWAITING_DONOR");
            }}
            className="rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:border-slate-500"
          >
            Kembali
          </button>
        </div>
      </form>
    );
  }

  /* --------------------- Fase: Terkonfirmasi / menunggu petugas -------------------- */
  if (phase === "CONFIRMED") {
    return (
      <div className="space-y-4 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
        <div>
          <p className="text-sm font-bold text-emerald-200">Konfirmasi terkirim!</p>
          <p className="mt-1 text-xs text-slate-300">
            Status pengajuan{" "}
            <strong className="font-mono text-white">{submitted.receiptNo}</strong> sekarang:{" "}
            <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
              MENUNGGU VERIFIKASI PETUGAS
            </span>
          </p>
          <p className="mt-2 text-[11px] text-slate-400">
            {submitted.jenisDonasi === "BARANG"
              ? "Petugas posko akan memeriksa kondisi barang saat tiba, lalu memverifikasinya dan menambahkannya ke stok posko."
              : "Petugas posko akan mencocokkan mutasi rekening, lalu memverifikasi dana masuk ke saldo posko."}
          </p>
        </div>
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

  /* -------------------------------- Fase: Dibatalkan ------------------------------- */
  return (
    <div className="space-y-3 py-2 text-center">
      <XCircle className="mx-auto h-10 w-10 text-slate-500" />
      <p className="text-sm font-semibold text-slate-300">
        Pengajuan <span className="font-mono">{submitted.receiptNo}</span> dibatalkan.
      </p>
      <button
        type="button"
        onClick={resetAll}
        className="rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
      >
        Buat Pengajuan Baru
      </button>
    </div>
  );
}
