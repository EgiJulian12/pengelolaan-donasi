"use client";

import React, { useEffect, useState } from "react";
import { Plus, Filter, Search, Pencil } from "lucide-react";
import { useSpl } from "@/components/spl-provider";
import { FadeIn, GlassCard, StatusBadge } from "@/components/ui/motion-primitives";
import { HoloLoading, HoloScanBar, useHoloLoading } from "@/components/ui/holo-loader";

interface Refugee {
  id: string;
  namaLengkap: string;
  nomorIdentitas: string;
  usia: number;
  jenisKelamin: string;
  kelompokRentan: string;
  kondisiKesehatan: string;
  posko: { id: string; namaPosko: string };
}

const EMPTY_FORM = {
  namaLengkap: "",
  nomorIdentitas: "",
  usia: 25,
  jenisKelamin: "Laki-laki",
  kelompokRentan: "TIDAK_ADA",
  kondisiKesehatan: "Sehat",
  poskoId: "",
};

export default function RefugeesPage() {
  const { config } = useSpl();
  const [refugees, setRefugees] = useState<Refugee[]>([]);
  const [shelters, setShelters] = useState<{ id: string; namaPosko: string }[]>([]);
  const [onlyRentan, setOnlyRentan] = useState(false);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const { loading, refreshing, begin, end } = useHoloLoading();

  const [form, setForm] = useState({ ...EMPTY_FORM });

  const vulnerableEnabled = Boolean(config?.features.vulnerablePriority);

  const load = async (q = search) => {
    begin();
    try {
      const params = new URLSearchParams();
      if (onlyRentan) params.set("rentan", "true");
      if (q.trim()) params.set("q", q.trim());
      const qs = params.toString();
      const [rRes, sRes] = await Promise.all([
        fetch(`/api/refugees${qs ? `?${qs}` : ""}`),
        fetch("/api/shelters"),
      ]);
      if (rRes.ok) {
        const d = await rRes.json();
        setRefugees(d.refugees ?? []);
      }
      if (sRes.ok) {
        const s = await sRes.json();
        setShelters(s.shelters ?? []);
        if (s.shelters?.[0]?.id) {
          setForm((prev) => (prev.poskoId ? prev : { ...prev, poskoId: s.shelters[0].id }));
        }
      }
    } finally {
      end();
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onlyRentan]);

  // Pencarian dengan debounce agar tidak memanggil API di setiap ketikan
  useEffect(() => {
    const t = setTimeout(() => {
      load(search);
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const openCreate = () => {
    setEditingId(null);
    setError("");
    setForm({ ...EMPTY_FORM, poskoId: shelters[0]?.id ?? "" });
    setShowForm(true);
  };

  const openEdit = (r: Refugee) => {
    setEditingId(r.id);
    setError("");
    setForm({
      namaLengkap: r.namaLengkap,
      nomorIdentitas: r.nomorIdentitas,
      usia: r.usia,
      jenisKelamin: r.jenisKelamin,
      kelompokRentan: r.kelompokRentan,
      kondisiKesehatan: r.kondisiKesehatan,
      poskoId: r.posko.id,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const payload = { ...form, usia: Number(form.usia) };
    const res = await fetch("/api/refugees", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingId ? { id: editingId, ...payload } : payload),
    });
    if (res.ok) {
      setShowForm(false);
      setEditingId(null);
      setForm({ ...EMPTY_FORM, poskoId: shelters[0]?.id ?? "" });
      load();
      return;
    }
    const data = await res.json().catch(() => null);
    setError(data?.message || "Gagal menyimpan data pengungsi.");
  };

  return (
    <div className="space-y-6">
      <FadeIn className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Data Pengungsi</h1>
          <p className="text-sm text-slate-400">
            Pendataan warga terdampak di posko pengungsian (FR-REF-01)
          </p>
        </div>

        <div className="flex items-center gap-2">
          {vulnerableEnabled && (
            <button
              onClick={() => setOnlyRentan(!onlyRentan)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                onlyRentan
                  ? "border-rose-400/50 bg-rose-500/10 text-rose-300"
                  : "border-slate-700/70 bg-slate-950/70 text-slate-300 hover:bg-slate-800/60"
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              Prioritas Kelompok Rentan
            </button>
          )}
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Tambah Pengungsi
          </button>
        </div>
      </FadeIn>

      <HoloScanBar active={refreshing} label="MENYINKRONKAN DATA PENGUNGSI" />

      {loading ? (
        <HoloLoading
          variant="table"
          count={6}
          label="MEMUAT DATA PENGUNGSI"
          sublabel="Mengambil daftar warga terdampak dari posko"
        />
      ) : (
        <>
      {showForm && (
        <FadeIn>
          <GlassCard hover={false}>
            <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-3">
              {editingId && (
                <p className="sm:col-span-3 text-xs font-semibold text-emerald-300">
                  Mode ubah data pengungsi
                </p>
              )}
              <input
                required
                placeholder="Nama Lengkap"
                value={form.namaLengkap}
                onChange={(e) => setForm({ ...form, namaLengkap: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="NIK / Nomor Identitas"
                value={form.nomorIdentitas}
                onChange={(e) => setForm({ ...form, nomorIdentitas: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                type="number"
                required
                min={0}
                max={120}
                placeholder="Usia"
                value={form.usia}
                onChange={(e) => setForm({ ...form, usia: Number(e.target.value) })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <select
                value={form.jenisKelamin}
                onChange={(e) => setForm({ ...form, jenisKelamin: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
              {vulnerableEnabled && (
                <select
                  value={form.kelompokRentan}
                  onChange={(e) => setForm({ ...form, kelompokRentan: e.target.value })}
                  className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                >
                  <option value="TIDAK_ADA">Bukan Kelompok Rentan</option>
                  <option value="BALITA">Balita</option>
                  <option value="LANSIA">Lansia</option>
                  <option value="IBU_HAMIL">Ibu Hamil</option>
                  <option value="DISABILITAS">Disabilitas</option>
                  <option value="SAKIT_KRONIS">Sakit Kronis</option>
                </select>
              )}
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
              <input
                required
                placeholder="Kondisi Kesehatan"
                value={form.kondisiKesehatan}
                onChange={(e) => setForm({ ...form, kondisiKesehatan: e.target.value })}
                className="sm:col-span-2 rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <div className="flex gap-2 sm:col-span-3">
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  {editingId ? "Simpan Perubahan" : "Simpan Pengungsi"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                  }}
                  className="rounded-xl border border-slate-700/70 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800/60"
                >
                  Batal
                </button>
              </div>
              {error && <p className="sm:col-span-3 text-xs text-rose-400">{error}</p>}
            </form>
          </GlassCard>
        </FadeIn>
      )}

      <FadeIn delay={0.05}>
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            placeholder="Cari nama atau NIK pengungsi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-700/70 bg-slate-950/70 py-2 pl-9 pr-3 text-sm"
          />
        </div>
      </FadeIn>

      <FadeIn delay={0.08}>
        <GlassCard hover={false} className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/60 text-xs font-semibold text-slate-300">
              <tr>
                <th className="px-4 py-3">Nama Lengkap</th>
                <th className="px-4 py-3">Usia / Gender</th>
                <th className="px-4 py-3">Posko</th>
                {vulnerableEnabled && <th className="px-4 py-3">Kelompok Rentan</th>}
                <th className="px-4 py-3">Kondisi Kesehatan</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {refugees.map((r) => (
                <tr key={r.id} className="hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-medium text-slate-100">
                    {r.namaLengkap}
                    <div className="font-mono text-[11px] text-slate-400">{r.nomorIdentitas}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-300">
                    {r.usia} th • {r.jenisKelamin}
                  </td>
                  <td className="px-4 py-3 text-slate-300">{r.posko.namaPosko}</td>
                  {vulnerableEnabled && (
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={r.kelompokRentan.replace("_", " ")}
                        tone={r.kelompokRentan === "TIDAK_ADA" ? "slate" : "rose"}
                      />
                    </td>
                  )}
                  <td className="px-4 py-3 text-slate-300">{r.kondisiKesehatan}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => openEdit(r)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700/70 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800/60"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Ubah
                    </button>
                  </td>
                </tr>
              ))}
              {refugees.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">
                    Belum ada data pengungsi yang cocok.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </GlassCard>
      </FadeIn>
        </>
      )}
    </div>
  );
}
