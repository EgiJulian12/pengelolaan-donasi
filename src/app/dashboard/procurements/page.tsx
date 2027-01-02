"use client";

import React, { useEffect, useState } from "react";
import { Plus, CheckCircle2, Wallet, Store } from "lucide-react";
import { useSpl } from "@/components/spl-provider";
import { FadeIn, GlassCard, StatusBadge } from "@/components/ui/motion-primitives";
import { HoloLoading, HoloScanBar, useHoloLoading } from "@/components/ui/holo-loader";

interface Procurement {
  id: string;
  nomorNotaPembelian: string;
  jumlahDibeli: number;
  totalBiaya: number;
  statusPengirimanBarang: string;
  pemasok: { namaPemasok: string };
  barangLogistik: { namaBarang: string; satuanDasar: string };
  posko: { namaPosko: string };
  kebutuhanBantuan: { id: string; jumlahDibutuhkan: number } | null;
}

interface NeedOption {
  id: string;
  poskoId: string;
  barangLogistikId: string;
  jumlahDibutuhkan: number;
  tingkatPrioritas: string;
  statusPemenuhan: string;
  barangLogistik: { namaBarang: string; satuanDasar: string };
  posko: { id: string; namaPosko: string };
}

export default function ProcurementsPage() {
  const { config } = useSpl();
  const [procurements, setProcurements] = useState<Procurement[]>([]);
  const [suppliers, setSuppliers] = useState<{ id: string; namaPemasok: string }[]>([]);
  const [shelters, setShelters] = useState<{ id: string; namaPosko: string }[]>([]);
  const [items, setItems] = useState<{ id: string; namaBarang: string }[]>([]);
  const [needs, setNeeds] = useState<NeedOption[]>([]);
  const [balance, setBalance] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [error, setError] = useState("");
  const { loading, refreshing, begin, end } = useHoloLoading();

  const [supplierForm, setSupplierForm] = useState({
    namaPemasok: "",
    jenisUsaha: "",
    alamatToko: "",
    nomorKontak: "",
  });

  const [form, setForm] = useState({
    poskoId: "",
    pemasokId: "",
    barangLogistikId: "",
    kebutuhanBantuanId: "",
    jumlahDibeli: 10,
    totalBiaya: 500000,
    // Dihasilkan di klien saat form dibuka agar tidak memicu hydration mismatch
    nomorNotaPembelian: "",
  });

  const openForm = () => {
    if (!showForm) {
      setForm((p) => ({
        ...p,
        nomorNotaPembelian: `PO-${Date.now().toString(36).toUpperCase()}-${Math.random()
          .toString(36)
          .slice(2, 5)
          .toUpperCase()}`,
      }));
    }
    setError("");
    setShowForm((v) => !v);
  };

  const load = async () => {
    begin();
    try {
      const [pRes, sRes, iRes, nRes] = await Promise.all([
        fetch("/api/procurements"),
        fetch("/api/shelters"),
        fetch("/api/items"),
        fetch("/api/needs"),
      ]);
      if (pRes.ok) {
        const d = await pRes.json();
        setProcurements(d.procurements ?? []);
        setSuppliers(d.suppliers ?? []);
        setBalance(d.availableBalance ?? 0);
        if (d.suppliers?.[0]?.id) {
          setForm((p) => (p.pemasokId ? p : { ...p, pemasokId: d.suppliers[0].id }));
        }
      }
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
      if (nRes.ok) {
        const n: NeedOption[] = (await nRes.json()).needs ?? [];
        setNeeds(n);
        // Jika pilihan posko/barang saat ini tidak punya KebutuhanBantuan yang cocok,
        // arahkan otomatis ke kebutuhan pertama agar form pengadaan tidak mentok.
        if (n.length > 0) {
          setForm((p) => {
            const hasMatch = n.some(
              (x) => x.poskoId === p.poskoId && x.barangLogistikId === p.barangLogistikId
            );
            if (hasMatch) return p;
            const first = n[0];
            return {
              ...p,
              poskoId: first.poskoId,
              barangLogistikId: first.barangLogistikId,
              kebutuhanBantuanId: first.id,
            };
          });
        }
      }
    } finally {
      end();
    }
  };

  useEffect(() => {
    if (config?.features.procurement) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  if (!config?.features.procurement) {
    return (
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-sm text-amber-200">
        Fitur Pengadaan ke Pemasok tidak aktif pada konfigurasi produk ini.
      </div>
    );
  }

  // C2 / FR-PRO-01: pilihan KebutuhanBantuan disaring sesuai posko & barang pengadaan
  const matchingNeeds = needs.filter(
    (n) => n.poskoId === form.poskoId && n.barangLogistikId === form.barangLogistikId
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const needId = form.kebutuhanBantuanId || matchingNeeds[0]?.id || "";
    if (!needId) {
      setError(
        "Belum ada data Kebutuhan Bantuan untuk posko dan barang ini. Catat kebutuhan bantuan terlebih dahulu."
      );
      return;
    }
    const res = await fetch("/api/procurements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        kebutuhanBantuanId: needId,
        jumlahDibeli: Number(form.jumlahDibeli),
        totalBiaya: Number(form.totalBiaya),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.message || "Gagal mencatat pengadaan.");
      return;
    }
    setShowForm(false);
    setForm((p) => ({ ...p, nomorNotaPembelian: "", kebutuhanBantuanId: "" }));
    load();
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/procurements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "SUPPLIER", ...supplierForm }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setError(data?.message || "Gagal menambahkan pemasok.");
      return;
    }
    setSupplierForm({ namaPemasok: "", jenisUsaha: "", alamatToko: "", nomorKontak: "" });
    setShowSupplierForm(false);
    if (data?.supplier?.id) {
      setForm((p) => ({ ...p, pemasokId: data.supplier.id }));
    }
    load();
  };

  const markReceived = async (id: string) => {
    setError("");
    const res = await fetch("/api/procurements", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, statusPengirimanBarang: "DITERIMA" }),
    });
    if (res.ok) {
      load();
      return;
    }
    const data = await res.json().catch(() => null);
    setError(data?.message || "Gagal memperbarui status pengadaan.");
  };

  return (
    <div className="space-y-6">
      <FadeIn className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Pengadaan & Pemasok</h1>
          <p className="text-sm text-slate-400">
            Pembelian logistik ke pemasok menggunakan dana Donasi Uang (FR-PRO-01..02)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-200">
            <Wallet className="h-4 w-4 text-amber-400" />
            Saldo Tersedia: Rp{balance.toLocaleString("id-ID")}
          </div>
          <button
            onClick={() => {
              setError("");
              setShowSupplierForm((v) => !v);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700/70 bg-slate-950/70 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800/60"
          >
            <Store className="h-4 w-4" />
            Tambah Pemasok
          </button>
          <button
            onClick={openForm}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Buat Pengadaan
          </button>
        </div>
      </FadeIn>

      <HoloScanBar active={refreshing} label="MENYINKRONKAN PENGADAAN" />

      {loading ? (
        <HoloLoading
          variant="list"
          count={5}
          label="MEMUAT DATA PENGADAAN & PEMASOK"
          sublabel="Menghitung saldo dana dan riwayat pembelian logistik"
        />
      ) : (
        <>
      {showSupplierForm && (
        <FadeIn>
          <GlassCard hover={false}>
            <form onSubmit={handleCreateSupplier} className="grid gap-3 sm:grid-cols-4">
              <input
                required
                placeholder="Nama Pemasok"
                value={supplierForm.namaPemasok}
                onChange={(e) => setSupplierForm({ ...supplierForm, namaPemasok: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Jenis Usaha (mis. Apotek & Alkes)"
                value={supplierForm.jenisUsaha}
                onChange={(e) => setSupplierForm({ ...supplierForm, jenisUsaha: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Alamat Toko"
                value={supplierForm.alamatToko}
                onChange={(e) => setSupplierForm({ ...supplierForm, alamatToko: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Nomor Kontak"
                value={supplierForm.nomorKontak}
                onChange={(e) => setSupplierForm({ ...supplierForm, nomorKontak: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="sm:col-span-4 rounded-xl bg-emerald-600 py-2 text-sm font-semibold text-white"
              >
                Simpan Pemasok
              </button>
              {error && <p className="sm:col-span-4 text-xs text-rose-400">{error}</p>}
            </form>
          </GlassCard>
        </FadeIn>
      )}

      {showForm && (
        <FadeIn>
          <GlassCard hover={false}>
            <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-3">
              <select
                value={form.poskoId}
                onChange={(e) =>
                  setForm({ ...form, poskoId: e.target.value, kebutuhanBantuanId: "" })
                }
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              >
                {shelters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.namaPosko}
                  </option>
                ))}
              </select>
              <select
                value={form.pemasokId}
                onChange={(e) => setForm({ ...form, pemasokId: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              >
                {suppliers.length === 0 && <option value="">Belum ada pemasok</option>}
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.namaPemasok}
                  </option>
                ))}
              </select>
              <select
                value={form.barangLogistikId}
                onChange={(e) =>
                  setForm({ ...form, barangLogistikId: e.target.value, kebutuhanBantuanId: "" })
                }
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              >
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.namaBarang}
                  </option>
                ))}
              </select>
              <select
                required
                value={form.kebutuhanBantuanId || matchingNeeds[0]?.id || ""}
                onChange={(e) => setForm({ ...form, kebutuhanBantuanId: e.target.value })}
                className="sm:col-span-2 rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              >
                {matchingNeeds.length === 0 && (
                  <option value="">Belum ada kebutuhan bantuan yang sesuai</option>
                )}
                {matchingNeeds.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.barangLogistik.namaBarang} — butuh {n.jumlahDibutuhkan}{" "}
                    {n.barangLogistik.satuanDasar} ({n.tingkatPrioritas})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                placeholder="Jumlah Dibeli"
                value={form.jumlahDibeli}
                onChange={(e) => setForm({ ...form, jumlahDibeli: Number(e.target.value) })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={1000}
                placeholder="Total Biaya (IDR)"
                value={form.totalBiaya}
                onChange={(e) => setForm({ ...form, totalBiaya: Number(e.target.value) })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Nomor Nota"
                value={form.nomorNotaPembelian}
                onChange={(e) => setForm({ ...form, nomorNotaPembelian: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              {error && <p className="col-span-full text-xs text-rose-400">{error}</p>}
              <button
                type="submit"
                className="sm:col-span-3 rounded-xl bg-emerald-600 py-2 text-sm font-semibold text-white"
              >
                Simpan Pengadaan
              </button>
            </form>
          </GlassCard>
        </FadeIn>
      )}

      <FadeIn delay={0.08} className="space-y-3">
        {error && !showForm && !showSupplierForm && <p className="text-xs text-rose-400">{error}</p>}
        {procurements.map((p) => (
          <GlassCard key={p.id} className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-slate-100">
                {p.barangLogistik.namaBarang} ({p.jumlahDibeli} {p.barangLogistik.satuanDasar})
              </p>
              <p className="text-xs text-slate-400">
                {p.pemasok.namaPemasok} • Nota: {p.nomorNotaPembelian} • Rp
                {p.totalBiaya.toLocaleString("id-ID")}
                {p.kebutuhanBantuan
                  ? ` • Kebutuhan: ${p.kebutuhanBantuan.jumlahDibutuhkan}`
                  : ""}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge
                label={p.statusPengirimanBarang.replace("_", " ")}
                tone={p.statusPengirimanBarang === "DITERIMA" ? "emerald" : "amber"}
              />
              {p.statusPengirimanBarang !== "DITERIMA" && (
                <button
                  onClick={() => markReceived(p.id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Tandai Diterima (+Stok)
                </button>
              )}
            </div>
          </GlassCard>
        ))}
        {procurements.length === 0 && (
          <p className="text-sm text-slate-400">Belum ada transaksi pengadaan.</p>
        )}
      </FadeIn>
        </>
      )}
    </div>
  );
}
