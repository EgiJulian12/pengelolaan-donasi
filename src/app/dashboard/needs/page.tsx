"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { useSpl } from "@/components/spl-provider";
import { FadeIn, GlassCard, StatusBadge } from "@/components/ui/motion-primitives";
import { HoloLoading, HoloScanBar, useHoloLoading } from "@/components/ui/holo-loader";

interface NeedItem {
  id: string;
  jumlahDibutuhkan: number;
  tingkatPrioritas: string;
  statusPemenuhan: string;
  posko: { id: string; namaPosko: string };
  barangLogistik: { id: string; namaBarang: string; satuanDasar: string };
}

const STATUS_OPTIONS = ["BELUM_TERPENUHI", "TERPENUHI_SEBAGIAN", "TERPENUHI"] as const;

export default function NeedsPage() {
  const { config, user } = useSpl();
  const [needs, setNeeds] = useState<NeedItem[]>([]);
  const [shelters, setShelters] = useState<{ id: string; namaPosko: string }[]>([]);
  const [items, setItems] = useState<{ id: string; namaBarang: string }[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const { loading, refreshing, begin, end } = useHoloLoading();

  const [form, setForm] = useState({
    poskoId: "",
    barangLogistikId: "",
    jumlahDibutuhkan: 20,
    tingkatPrioritas: "TINGGI",
  });

  const canManage = Boolean(
    user?.roles.some((r) => r === "PANITIA" || r === "CONTACT_PERSON")
  );

  const load = async () => {
    begin();
    try {
      const [nRes, sRes, iRes] = await Promise.all([
        fetch("/api/needs"),
        fetch("/api/shelters"),
        fetch("/api/items"),
      ]);
      if (nRes.ok) setNeeds((await nRes.json()).needs ?? []);
      if (sRes.ok) {
        const s = (await sRes.json()).shelters ?? [];
        setShelters(s);
        if (s[0]?.id) setForm((p) => (p.poskoId ? p : { ...p, poskoId: s[0].id }));
      }
      if (iRes.ok) {
        const c = (await iRes.json()).catalog ?? [];
        setItems(c);
        if (c[0]?.id) setForm((p) => (p.barangLogistikId ? p : { ...p, barangLogistikId: c[0].id }));
      }
    } finally {
      end();
    }
  };

  useEffect(() => {
    if (config?.features.needsAssessment) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  if (!config?.features.needsAssessment) {
    return (
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-sm text-amber-200">
        Fitur Identifikasi Kebutuhan Bantuan tidak aktif pada konfigurasi produk ini.
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/needs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, jumlahDibutuhkan: Number(form.jumlahDibutuhkan) }),
    });
    if (res.ok) {
      setShowForm(false);
      load();
      return;
    }
    const data = await res.json().catch(() => null);
    setError(data?.message || "Gagal menambahkan kebutuhan bantuan.");
  };

  const updateStatus = async (id: string, statusPemenuhan: string) => {
    setError("");
    const res = await fetch("/api/needs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, statusPemenuhan }),
    });
    if (res.ok) {
      load();
      return;
    }
    const data = await res.json().catch(() => null);
    setError(data?.message || "Gagal memperbarui status pemenuhan.");
  };

  return (
    <div className="space-y-6">
      <FadeIn className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Kebutuhan Bantuan Posko</h1>
          <p className="text-sm text-slate-400">
            Daftar kebutuhan prioritas sebagai acuan donatur dan pengadaan (FR-REF-02)
          </p>
        </div>
        {canManage && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Catat Kebutuhan
          </button>
        )}
      </FadeIn>

      <HoloScanBar active={refreshing} label="MENYINKRONKAN KEBUTUHAN" />

      {loading ? (
        <HoloLoading
          variant="cards"
          count={4}
          label="MEMUAT KEBUTUHAN BANTUAN"
          sublabel="Mengambil daftar kebutuhan prioritas posko"
        />
      ) : (
        <>
      {showForm && (
        <FadeIn>
          <GlassCard hover={false}>
            <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-4">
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
                value={form.barangLogistikId}
                onChange={(e) => setForm({ ...form, barangLogistikId: e.target.value })}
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
                value={form.jumlahDibutuhkan}
                onChange={(e) => setForm({ ...form, jumlahDibutuhkan: Number(e.target.value) })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <select
                  value={form.tingkatPrioritas}
                  onChange={(e) => setForm({ ...form, tingkatPrioritas: e.target.value })}
                  className="flex-1 rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                >
                  <option value="KRITIS">KRITIS</option>
                  <option value="TINGGI">TINGGI</option>
                  <option value="SEDANG">SEDANG</option>
                  <option value="RENDAH">RENDAH</option>
                </select>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
                >
                  Simpan
                </button>
              </div>
              {error && <p className="sm:col-span-4 text-xs text-rose-400">{error}</p>}
            </form>
          </GlassCard>
        </FadeIn>
      )}

      {error && !showForm && <p className="text-xs text-rose-400">{error}</p>}

      <FadeIn delay={0.08} className="grid gap-4 md:grid-cols-2">
        {needs.map((n) => (
          <GlassCard key={n.id}>
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-bold text-slate-100">{n.barangLogistik.namaBarang}</h2>
                <p className="text-xs text-slate-400">
                  {n.posko.namaPosko} • Dibutuhkan: {n.jumlahDibutuhkan}{" "}
                  {n.barangLogistik.satuanDasar}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <StatusBadge
                  label={n.tingkatPrioritas}
                  tone={n.tingkatPrioritas === "KRITIS" ? "rose" : "amber"}
                />
                <StatusBadge label={n.statusPemenuhan.replace("_", " ")} tone="blue" />
              </div>
            </div>
            {canManage && (
              <div className="mt-3 flex items-center gap-2 border-t border-slate-800 pt-3">
                <label className="text-[11px] font-medium text-slate-400">
                  Status pemenuhan:
                </label>
                <select
                  value={n.statusPemenuhan}
                  onChange={(e) => updateStatus(n.id, e.target.value)}
                  className="flex-1 rounded-lg border border-slate-700/70 px-2.5 py-1.5 text-xs"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </GlassCard>
        ))}
        {needs.length === 0 && (
          <p className="text-sm text-slate-400">Belum ada kebutuhan bantuan yang dicatat.</p>
        )}
      </FadeIn>
        </>
      )}
    </div>
  );
}
