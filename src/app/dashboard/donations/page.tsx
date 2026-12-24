"use client";

import React, { useEffect, useState } from "react";
import { Plus, Wallet, Package, CheckCircle2 } from "lucide-react";
import { useSpl } from "@/components/spl-provider";
import { FadeIn, GlassCard, StatusBadge } from "@/components/ui/motion-primitives";

interface DonationRecord {
  id: string;
  nomorTandaTerima: string;
  tanggalTerima: string;
  jenisDonasi: "BARANG" | "UANG";
  catatanPenerimaan: string | null;
  donatur: { namaDonatur: string; jenisDonatur: string };
  petugas: { namaLengkap: string };
  posko: { namaPosko: string };
  barang?: {
    jumlahBarang: number;
    satuan: string;
    kondisiKelayakan: string;
    barangLogistik: { namaBarang: string };
  };
  uang?: { nominalUang: number; caraPenyerahan: string; peruntukanDana: string };
}

export default function DonationsPage() {
  const { config, user } = useSpl();
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [cashBalance, setCashBalance] = useState(0);
  const [shelters, setShelters] = useState<{ id: string; namaPosko: string }[]>([]);
  const [items, setItems] = useState<
    { id: string; namaBarang: string; satuanDasar: string; apakahMudahKedaluwarsa?: boolean }[]
  >([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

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
  });

  const load = async () => {
    const [dRes, sRes, iRes] = await Promise.all([
      fetch("/api/donations"),
      fetch("/api/shelters"),
      fetch("/api/items"),
    ]);
    if (dRes.ok) {
      const d = await dRes.json();
      setDonations(d.donations ?? []);
      setCashBalance(d.cashBalance ?? 0);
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
  };

  useEffect(() => {
    load();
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
      }));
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

  return (
    <div className="space-y-6">
      <FadeIn className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Penerimaan Donasi</h1>
          <p className="text-sm text-slate-500">
            Pencatatan donasi barang (otomatis masuk stok)
            {cashEnabled ? " dan donasi uang untuk pengadaan (FR-DON-01..02)." : " (FR-DON-01)."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {cashEnabled && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800">
              <Wallet className="h-4 w-4 text-amber-600" />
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

      {error && !showForm && <p className="text-xs text-rose-600">{error}</p>}

      {showForm && (
        <FadeIn>
          <GlassCard hover={false}>
            <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-3">
              <select
                value={form.poskoId}
                onChange={(e) => setForm({ ...form, poskoId: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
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
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="BARANG">Donasi Barang</option>
                {cashEnabled && <option value="UANG">Donasi Uang</option>}
              </select>

              <input
                required
                placeholder="Nama Donatur"
                value={form.namaDonatur}
                onChange={(e) => setForm({ ...form, namaDonatur: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <select
                value={form.jenisDonatur}
                onChange={(e) => setForm({ ...form, jenisDonatur: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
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
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Alamat Asal"
                value={form.alamatAsal}
                onChange={(e) => setForm({ ...form, alamatAsal: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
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
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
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
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Satuan"
                    value={form.satuan}
                    onChange={(e) => setForm({ ...form, satuan: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  {expiryEnabled && (
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-medium text-slate-500">
                        Tanggal Kedaluwarsa {expiryRequired ? "(wajib untuk barang mudah kedaluwarsa)" : "(opsional)"}
                      </label>
                      <input
                        type="date"
                        required={expiryRequired}
                        value={form.tanggalKedaluwarsa}
                        onChange={(e) => setForm({ ...form, tanggalKedaluwarsa: e.target.value })}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                    </div>
                  )}
                  <select
                    value={form.kondisiKelayakan}
                    onChange={(e) => setForm({ ...form, kondisiKelayakan: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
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
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Cara Penyerahan"
                    value={form.caraPenyerahan}
                    onChange={(e) => setForm({ ...form, caraPenyerahan: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Peruntukan Dana"
                    value={form.peruntukanDana}
                    onChange={(e) => setForm({ ...form, peruntukanDana: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </>
              )}

              {error && <p className="sm:col-span-3 text-xs text-rose-600">{error}</p>}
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

      <FadeIn delay={0.08} className="space-y-3">
        {donations.map((d) => (
          <GlassCard key={d.id} className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className={`rounded-xl p-2.5 ${
                  d.jenisDonasi === "UANG" ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"
                }`}
              >
                {d.jenisDonasi === "UANG" ? (
                  <Wallet className="h-5 w-5" />
                ) : (
                  <Package className="h-5 w-5" />
                )}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {d.donatur.namaDonatur}{" "}
                  <span className="font-mono text-xs font-normal text-slate-400">
                    ({d.nomorTandaTerima})
                  </span>
                </p>
                <p className="text-xs text-slate-500">
                  {d.posko.namaPosko} • Dicatat oleh {d.petugas.namaLengkap}
                </p>
                {d.catatanPenerimaan && (
                  <p className="mt-0.5 text-[11px] text-slate-400">{d.catatanPenerimaan}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 text-right">
              {d.jenisDonasi === "BARANG" && d.barang ? (
                <div>
                  <p className="text-sm font-bold text-slate-900">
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
                  <p className="text-sm font-bold text-amber-700">
                    Rp{d.uang.nominalUang.toLocaleString("id-ID")}
                  </p>
                  <StatusBadge label={d.uang.caraPenyerahan} tone="amber" />
                </div>
              ) : null}
              {d.jenisDonasi === "BARANG" &&
                d.barang &&
                d.barang.kondisiKelayakan !== "LAYAK" &&
                canVerify && (
                  <button
                    onClick={() => verifyLayak(d.id)}
                    disabled={verifyingId === d.id}
                    className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {verifyingId === d.id ? "Memproses..." : "Verifikasi LAYAK (+Stok)"}
                  </button>
                )}
            </div>
          </GlassCard>
        ))}
        {donations.length === 0 && (
          <p className="text-sm text-slate-400">Belum ada donasi yang tercatat.</p>
        )}
      </FadeIn>
    </div>
  );
}
