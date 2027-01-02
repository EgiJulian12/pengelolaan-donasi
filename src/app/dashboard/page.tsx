"use client";

import { useEffect, useState } from "react";
import {
  Users,
  Package,
  HeartHandshake,
  Truck,
  AlertTriangle,
  Wallet,
  Building2,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { useSpl } from "@/components/spl-provider";
import { FadeIn, GlassCard, StatusBadge } from "@/components/ui/motion-primitives";
import { HoloLoading, HoloScanBar, useHoloLoading } from "@/components/ui/holo-loader";

interface SummaryData {
  totalPosko: number;
  totalPengungsi: number;
  totalRentan: number;
  totalStokUnit: number;
  totalDonasiBarang: number;
  totalDistribusi: number;
  totalDonasiUang: number;
  totalPengadaan: number;
  expiringSoonCount: number;
  stokChart: { kategori: string; jumlah: number }[];
  recentDistributions?: {
    id: string;
    jumlahDisalurkan: number;
    tanggalWaktuDistribusi: string;
    stok: { barangLogistik: { namaBarang: string; satuanDasar: string }; posko: { namaPosko: string } };
    pengungsi: { namaLengkap: string; kelompokRentan: string };
    petugas: { namaLengkap: string };
  }[];
}

export default function DashboardPage() {
  const { config, user } = useSpl();
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const { loading, refreshing, begin, end } = useHoloLoading();

  const loadSummary = async () => {
    begin();
    try {
      const r = await fetch("/api/reports/summary");
      const d = r.ok ? await r.json() : null;
      setSummary(d?.summary ?? null);
    } catch {
      setSummary(null);
    } finally {
      end();
    }
  };

  useEffect(() => {
    loadSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const f = config?.features;

  const kpis = [
    {
      label: "Total Pengungsi",
      value: summary?.totalPengungsi ?? 0,
      sub: f?.vulnerablePriority ? `${summary?.totalRentan ?? 0} kelompok rentan` : "Terdata di posko",
      icon: Users,
      color: "text-sky-400 bg-sky-500/10",
    },
    {
      label: "Total Stok Logistik",
      value: `${summary?.totalStokUnit ?? 0} unit`,
      sub: `${summary?.totalDonasiBarang ?? 0} penerimaan barang`,
      icon: Package,
      color: "text-emerald-400 bg-emerald-500/10",
    },
    {
      label: "Total Distribusi",
      value: `${summary?.totalDistribusi ?? 0} transaksi`,
      sub: "Penyaluran ke pengungsi",
      icon: Truck,
      color: "text-violet-400 bg-violet-500/10",
    },
    ...(f?.cashDonation
      ? [
          {
            label: "Saldo Donasi Uang",
            value: `Rp${((summary?.totalDonasiUang ?? 0) - (summary?.totalPengadaan ?? 0)).toLocaleString("id-ID")}`,
            sub: `Masuk Rp${(summary?.totalDonasiUang ?? 0).toLocaleString("id-ID")}`,
            icon: Wallet,
            color: "text-amber-400 bg-amber-500/10",
          },
        ]
      : [
          {
            label: "Posko Aktif",
            value: summary?.totalPosko ?? 1,
            sub: f?.shelterScale === "SINGLE" ? "Mode Posko Tunggal" : "Mode Multi-Posko",
            icon: Building2,
            color: "text-amber-400 bg-amber-500/10",
          },
        ]),
  ];

  return (
    <div className="space-y-6">
      <FadeIn className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">
            Selamat datang, {user?.namaLengkap}
          </h1>
          <p className="text-sm text-slate-400">
            Ringkasan operasional tanggap darurat pada varian{" "}
            <span className="font-semibold text-emerald-300">{config?.name}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <StatusBadge label={`Skala: ${f?.shelterScale ?? "SINGLE"}`} tone="emerald" />
          <StatusBadge label={`Bahasa: ${f?.language?.toUpperCase() ?? "ID"}`} tone="blue" />
          {f?.publicPortal && <StatusBadge label="Portal Transparansi Aktif" tone="blue" />}
          {f?.procurement && <StatusBadge label="Pengadaan Aktif" tone="purple" />}
          {f?.digitalSignature && <StatusBadge label="TTD Digital" tone="amber" />}
        </div>
      </FadeIn>

      <HoloScanBar active={refreshing} label="MENYINKRONKAN RINGKASAN" />

      {loading ? (
        <HoloLoading
          variant="dashboard"
          label="MEMUAT RINGKASAN OPERASIONAL"
          sublabel="Menghitung stok, pengungsi, donasi, dan distribusi terkini"
        />
      ) : (
        <>
      {f?.expiryTracking && (summary?.expiringSoonCount ?? 0) > 0 && (
        <FadeIn delay={0.05}>
          <div className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />
            <span>
              <strong>Peringatan Kedaluwarsa (FR-LOG-02):</strong> Terdapat{" "}
              <strong>{summary?.expiringSoonCount}</strong> item stok yang mendekati tanggal
              kedaluwarsa (≤ 14 hari). Segera prioritaskan penyalurannya!
            </span>
          </div>
        </FadeIn>
      )}

      {/* KPI Cards */}
      <FadeIn delay={0.08} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <GlassCard key={k.label}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-400">{k.label}</p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-100">{k.value}</p>
                  <p className="mt-1 text-xs text-slate-400">{k.sub}</p>
                </div>
                <div className={`rounded-xl p-2.5 ${k.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </GlassCard>
          );
        })}
      </FadeIn>

      {/* Chart */}
      <FadeIn delay={0.14}>
        <GlassCard hover={false}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-100">
                Distribusi Stok per Kategori Barang
              </h2>
              <p className="text-xs text-slate-400">
                Visualisasi ketersediaan stok logistik terkini (FR-REP-01)
              </p>
            </div>
            <HeartHandshake className="h-5 w-5 text-emerald-400" />
          </div>
          <div className="h-72 w-full">
            {summary?.stokChart?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.stokChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="kategori" tick={{ fontSize: 12, fill: "#94a3b8" }} stroke="#334155" />
                  <YAxis tick={{ fontSize: 12, fill: "#94a3b8" }} stroke="#334155" />
                  <Tooltip
                    cursor={{ fill: "rgba(56,189,248,0.08)" }}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid rgba(56,189,248,0.35)",
                      backgroundColor: "#0b1220",
                      color: "#e2e8f0",
                      fontSize: "12px",
                      boxShadow: "0 0 24px rgba(56,189,248,0.18)",
                    }}
                    labelStyle={{ color: "#7dd3fc", fontWeight: 700 }}
                    itemStyle={{ color: "#e2e8f0" }}
                  />
                  <Bar dataKey="jumlah" fill="#22d3ee" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Belum ada data stok untuk ditampilkan.
              </div>
            )}
          </div>
        </GlassCard>
      </FadeIn>

      {/* Riwayat distribusi terkini (FR-REP-01) */}
      <FadeIn delay={0.18}>
        <GlassCard hover={false}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-100">Riwayat Distribusi Terkini</h2>
              <p className="text-xs text-slate-400">5 penyaluran bantuan terakhir ke pengungsi</p>
            </div>
            <Truck className="h-5 w-5 text-violet-400" />
          </div>
          <div className="space-y-2.5">
            {summary?.recentDistributions?.length ? (
              summary.recentDistributions.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-100">
                      {d.stok.barangLogistik.namaBarang} ({d.jumlahDisalurkan}{" "}
                      {d.stok.barangLogistik.satuanDasar}) → {d.pengungsi.namaLengkap}
                    </p>
                    <p className="mt-0.5 text-slate-400">
                      {d.stok.posko.namaPosko} • Penyalur: {d.petugas.namaLengkap}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    {new Date(d.tanggalWaktuDistribusi).toLocaleDateString("id-ID")}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">Belum ada riwayat distribusi.</p>
            )}
          </div>
        </GlassCard>
      </FadeIn>
        </>
      )}
    </div>
  );
}
