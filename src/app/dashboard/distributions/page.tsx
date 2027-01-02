"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Plus, Truck } from "lucide-react";
import { useSpl } from "@/components/spl-provider";
import { FadeIn, GlassCard, StatusBadge } from "@/components/ui/motion-primitives";
import { HoloLoading, HoloScanBar, useHoloLoading } from "@/components/ui/holo-loader";
import { SignaturePad } from "@/components/ui/signature-pad";

interface Distribution {
  id: string;
  tanggalWaktuDistribusi: string;
  jumlahDisalurkan: number;
  keteranganPenyaluran: string | null;
  tandaTanganAtauParafPenerima: string | null;
  stok: {
    id: string;
    barangLogistik: { namaBarang: string; satuanDasar: string };
    posko: { id: string; namaPosko: string };
  };
  pengungsi: { id: string; namaLengkap: string; kelompokRentan: string };
  petugas: { namaLengkap: string };
}

interface StockOption {
  id: string;
  jumlahTersedia: number;
  lokasiPenyimpanan: string;
  barangLogistik: { namaBarang: string; satuanDasar: string };
  posko: { id: string; namaPosko: string };
}

interface RefugeeOption {
  id: string;
  namaLengkap: string;
  kelompokRentan: string;
  posko: { id: string; namaPosko: string };
}

export default function DistributionsPage() {
  const { config } = useSpl();
  const [distributions, setDistributions] = useState<Distribution[]>([]);
  const [stocks, setStocks] = useState<StockOption[]>([]);
  const [refugees, setRefugees] = useState<RefugeeOption[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const { loading, refreshing, begin, end } = useHoloLoading();

  const signatureEnabled = Boolean(config?.features.digitalSignature);
  const vulnerableEnabled = Boolean(config?.features.vulnerablePriority);

  const [form, setForm] = useState({
    stokId: "",
    pengungsiId: "",
    jumlahDisalurkan: 1,
    keteranganPenyaluran: "",
    tandaTanganAtauParafPenerima: "",
  });

  const load = async () => {
    begin();
    try {
      const [dRes, iRes, rRes] = await Promise.all([
        fetch("/api/distributions"),
        fetch("/api/items"),
        fetch("/api/refugees"),
      ]);
      if (dRes.ok) setDistributions((await dRes.json()).distributions ?? []);
      if (iRes.ok) {
        const s = (await iRes.json()).stocks ?? [];
        setStocks(s);
        if (s[0]?.id) setForm((p) => (p.stokId ? p : { ...p, stokId: s[0].id }));
      }
      if (rRes.ok) {
        const r = (await rRes.json()).refugees ?? [];
        setRefugees(r);
        if (r[0]?.id) setForm((p) => (p.pengungsiId ? p : { ...p, pengungsiId: r[0].id }));
      }
    } finally {
      end();
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedStock = stocks.find((s) => s.id === form.stokId);
  const selectedStockPoskoId = selectedStock?.posko.id;

  // Hanya tampilkan pengungsi dari posko yang sama dengan stok terpilih
  // (server menolak distribusi lintas posko dengan CROSS_SHELTER_DISTRIBUTION).
  const eligibleRefugees = useMemo(() => {
    const sameShelter = selectedStockPoskoId
      ? refugees.filter((r) => r.posko.id === selectedStockPoskoId)
      : refugees;
    if (!vulnerableEnabled) return sameShelter;
    // Urutkan prioritas kelompok rentan lebih dulu
    return [...sameShelter].sort((a, b) => {
      const aVuln = a.kelompokRentan !== "TIDAK_ADA" ? 0 : 1;
      const bVuln = b.kelompokRentan !== "TIDAK_ADA" ? 0 : 1;
      return aVuln - bVuln;
    });
  }, [refugees, selectedStockPoskoId, vulnerableEnabled]);

  const handleStockChange = (stokId: string) => {
    const stock = stocks.find((s) => s.id === stokId);
    const nextRefugees = stock
      ? refugees.filter((r) => r.posko.id === stock.posko.id)
      : refugees;
    setForm((p) => ({
      ...p,
      stokId,
      pengungsiId: nextRefugees.some((r) => r.id === p.pengungsiId)
        ? p.pengungsiId
        : nextRefugees[0]?.id ?? "",
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.stokId || !form.pengungsiId) {
      setError("Pilih stok barang dan pengungsi penerima terlebih dahulu.");
      return;
    }
    const res = await fetch("/api/distributions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, jumlahDisalurkan: Number(form.jumlahDisalurkan) }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.message || "Gagal mencatat distribusi.");
      return;
    }
    setShowForm(false);
    setForm((p) => ({ ...p, keteranganPenyaluran: "", tandaTanganAtauParafPenerima: "" }));
    load();
  };

  return (
    <div className="space-y-6">
      <FadeIn className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Distribusi Bantuan</h1>
          <p className="text-sm text-slate-400">
            Penyaluran stok posko ke pengungsi (FR-DST-01
            {signatureEnabled ? " + Tanda Tangan Digital FR-DST-02" : ""})
          </p>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Catat Penyaluran
        </button>
      </FadeIn>

      <HoloScanBar active={refreshing} label="MENYINKRONKAN DISTRIBUSI" />

      {loading ? (
        <HoloLoading
          variant="list"
          count={5}
          label="MEMUAT DATA DISTRIBUSI"
          sublabel="Mengambil riwayat penyaluran bantuan ke pengungsi"
        />
      ) : (
        <>
      {showForm && (
        <FadeIn>
          <GlassCard hover={false}>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-4">
                <select
                  value={form.stokId}
                  onChange={(e) => handleStockChange(e.target.value)}
                  className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                >
                  {stocks.length === 0 && <option value="">Belum ada stok</option>}
                  {stocks.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.barangLogistik.namaBarang} — {s.posko.namaPosko} (Sisa: {s.jumlahTersedia})
                    </option>
                  ))}
                </select>
                <select
                  value={form.pengungsiId}
                  onChange={(e) => setForm({ ...form, pengungsiId: e.target.value })}
                  className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                >
                  {eligibleRefugees.length === 0 && (
                    <option value="">Tidak ada pengungsi di posko ini</option>
                  )}
                  {eligibleRefugees.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.namaLengkap}
                      {vulnerableEnabled && r.kelompokRentan !== "TIDAK_ADA"
                        ? ` [${r.kelompokRentan.replace("_", " ")}]`
                        : ""}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={selectedStock?.jumlahTersedia}
                  value={form.jumlahDisalurkan}
                  onChange={(e) => setForm({ ...form, jumlahDisalurkan: Number(e.target.value) })}
                  className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Keterangan penyaluran"
                  value={form.keteranganPenyaluran}
                  onChange={(e) => setForm({ ...form, keteranganPenyaluran: e.target.value })}
                  className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                />
              </div>

              {signatureEnabled && (
                <SignaturePad
                  onChange={(dataUrl) =>
                    setForm((p) => ({ ...p, tandaTanganAtauParafPenerima: dataUrl }))
                  }
                />
              )}

              {error && <p className="text-xs text-rose-400">{error}</p>}
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Simpan Distribusi
              </button>
            </form>
          </GlassCard>
        </FadeIn>
      )}

      <FadeIn delay={0.08} className="space-y-3">
        {distributions.map((d) => (
          <GlassCard key={d.id} className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-500/10 p-2.5 text-violet-400">
                <Truck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-100">
                  {d.stok.barangLogistik.namaBarang} ({d.jumlahDisalurkan}{" "}
                  {d.stok.barangLogistik.satuanDasar}) → {d.pengungsi.namaLengkap}
                </p>
                <p className="text-xs text-slate-400">
                  {d.stok.posko.namaPosko} • Penyalur: {d.petugas.namaLengkap}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {d.tandaTanganAtauParafPenerima && (
                <img
                  src={d.tandaTanganAtauParafPenerima}
                  alt="Paraf Penerima"
                  className="h-9 w-20 rounded border border-slate-700/70 bg-slate-950/70 object-contain"
                />
              )}
              <StatusBadge
                label={new Date(d.tanggalWaktuDistribusi).toLocaleDateString("id-ID")}
                tone="slate"
              />
            </div>
          </GlassCard>
        ))}
        {distributions.length === 0 && (
          <p className="text-sm text-slate-400">Belum ada riwayat distribusi.</p>
        )}
      </FadeIn>
        </>
      )}
    </div>
  );
}
