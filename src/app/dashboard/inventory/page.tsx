"use client";

import React, { useEffect, useState } from "react";
import { Plus, AlertCircle } from "lucide-react";
import { useSpl } from "@/components/spl-provider";
import { FadeIn, GlassCard, StatusBadge } from "@/components/ui/motion-primitives";
import { HoloLoading, HoloScanBar, useHoloLoading } from "@/components/ui/holo-loader";

interface StockItem {
  id: string;
  jumlahTersedia: number;
  lokasiPenyimpanan: string;
  tanggalKedaluwarsaTerdekat: string | null;
  expiryStatus: "AMAN" | "MENDEKATI" | "KEDALUWARSA" | null;
  barangLogistik: { namaBarang: string; kategoriBarang: string; satuanDasar: string };
  posko: { namaPosko: string };
}

type ExpiryFilter = "ALL" | "KEDALUWARSA" | "MENDEKATI";

export default function InventoryPage() {
  const { config, user } = useSpl();
  const [stocks, setStocks] = useState<StockItem[]>([]);
  const [expiryFilter, setExpiryFilter] = useState<ExpiryFilter>("ALL");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const { loading, refreshing, begin, end } = useHoloLoading();
  const [form, setForm] = useState({
    namaBarang: "",
    kategoriBarang: "Pangan",
    satuanDasar: "Dus",
    apakahMudahKedaluwarsa: false,
  });

  const expiryEnabled = Boolean(config?.features.expiryTracking);
  const isPanitia = Boolean(user?.roles.includes("PANITIA"));

  const load = async () => {
    begin();
    try {
      const res = await fetch("/api/items");
      if (res.ok) {
        const data = await res.json();
        setStocks(data.stocks ?? []);
      }
    } finally {
      end();
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setShowForm(false);
      setForm({ ...form, namaBarang: "" });
      load();
      return;
    }
    const data = await res.json().catch(() => null);
    setError(data?.message || "Gagal menambahkan jenis barang.");
  };

  const expiredCount = stocks.filter((s) => s.expiryStatus === "KEDALUWARSA").length;
  const nearExpiryCount = stocks.filter((s) => s.expiryStatus === "MENDEKATI").length;

  const visibleStocks = stocks.filter((s) => {
    if (!expiryEnabled || expiryFilter === "ALL") return true;
    return s.expiryStatus === expiryFilter;
  });

  return (
    <div className="space-y-6">
      <FadeIn className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Stok & Katalog Barang Logistik</h1>
          <p className="text-sm text-slate-400">
            Pemantauan persediaan barang per posko (FR-LOG-01
            {expiryEnabled ? ", FR-LOG-02 Pemantauan Kedaluwarsa Aktif" : ""})
          </p>
        </div>

        {isPanitia && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Tambah Jenis Barang
          </button>
        )}
      </FadeIn>

      <HoloScanBar active={refreshing} label="MENYINKRONKAN STOK LOGISTIK" />

      {loading ? (
        <HoloLoading
          variant="cards"
          count={6}
          label="MEMUAT STOK & KATALOG BARANG"
          sublabel="Menghitung persediaan logistik per posko"
        />
      ) : (
        <>
      {expiryEnabled && (
        <FadeIn className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          <span className="flex flex-wrap items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
            {expiredCount > 0 && (
              <span>
                <strong>{expiredCount}</strong> item sudah kedaluwarsa
              </span>
            )}
            {expiredCount > 0 && nearExpiryCount > 0 && <span>•</span>}
            {nearExpiryCount > 0 && (
              <span>
                <strong>{nearExpiryCount}</strong> item mendekati kedaluwarsa (≤ 14 hari)
              </span>
            )}
            {expiredCount === 0 && nearExpiryCount === 0 && (
              <span>Tidak ada item kedaluwarsa atau mendekati kedaluwarsa.</span>
            )}
          </span>
          <div className="flex gap-1.5">
            {(
              [
                { key: "ALL", label: "Semua" },
                { key: "KEDALUWARSA", label: `Kedaluwarsa (${expiredCount})` },
                { key: "MENDEKATI", label: `Mendekati (${nearExpiryCount})` },
              ] as { key: ExpiryFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.key}
                onClick={() => setExpiryFilter(opt.key)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  expiryFilter === opt.key
                    ? "border-amber-400 bg-amber-500/20 text-amber-200"
                    : "border-amber-500/30 bg-slate-950/70 text-amber-300 hover:bg-amber-500/20"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </FadeIn>
      )}

      {showForm && (
        <FadeIn>
          <GlassCard hover={false}>
            <form onSubmit={handleCreateItem} className="grid gap-3 sm:grid-cols-4">
              <input
                required
                placeholder="Nama Barang Logistik"
                value={form.namaBarang}
                onChange={(e) => setForm({ ...form, namaBarang: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Kategori (Pangan/Medis/Sandang)"
                value={form.kategoriBarang}
                onChange={(e) => setForm({ ...form, kategoriBarang: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Satuan Dasar"
                value={form.satuanDasar}
                onChange={(e) => setForm({ ...form, satuanDasar: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              {expiryEnabled && (
                <label className="flex items-center gap-2 text-xs font-medium text-slate-300">
                  <input
                    type="checkbox"
                    checked={form.apakahMudahKedaluwarsa}
                    onChange={(e) =>
                      setForm({ ...form, apakahMudahKedaluwarsa: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-600"
                  />
                  Mudah kedaluwarsa
                </label>
              )}
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Simpan Katalog
              </button>
              {error && <p className="sm:col-span-4 text-xs text-rose-400">{error}</p>}
            </form>
          </GlassCard>
        </FadeIn>
      )}

      <FadeIn delay={0.08} className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleStocks.map((s) => (
          <GlassCard key={s.id}>
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                  {s.barangLogistik.kategoriBarang}
                </span>
                <h2 className="text-base font-bold text-slate-100">
                  {s.barangLogistik.namaBarang}
                </h2>
                <p className="text-xs text-slate-400">
                  {s.posko.namaPosko} • {s.lokasiPenyimpanan}
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-extrabold text-slate-100">{s.jumlahTersedia}</p>
                <p className="text-xs text-slate-400">{s.barangLogistik.satuanDasar}</p>
              </div>
            </div>

            {expiryEnabled && s.expiryStatus && (
              <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
                <span className="flex items-center gap-1 text-slate-400">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Exp: {new Date(s.tanggalKedaluwarsaTerdekat!).toLocaleDateString("id-ID")}
                </span>
                <StatusBadge
                  label={s.expiryStatus}
                  tone={
                    s.expiryStatus === "KEDALUWARSA"
                      ? "rose"
                      : s.expiryStatus === "MENDEKATI"
                      ? "amber"
                      : "emerald"
                  }
                />
              </div>
            )}
          </GlassCard>
        ))}
        {visibleStocks.length === 0 && (
          <p className="text-sm text-slate-400">Belum ada data stok untuk ditampilkan.</p>
        )}
      </FadeIn>
        </>
      )}
    </div>
  );
}
