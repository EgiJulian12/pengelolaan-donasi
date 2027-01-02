"use client";

import React, { useEffect, useState } from "react";
import { Download, ShieldCheck, UserPlus, Power } from "lucide-react";
import { useSpl } from "@/components/spl-provider";
import { FadeIn, GlassCard, StatusBadge } from "@/components/ui/motion-primitives";
import { HoloLoading, HoloScanBar, useHoloLoading } from "@/components/ui/holo-loader";

interface PetugasItem {
  id: string;
  namaLengkap: string;
  email: string;
  nomorTelepon: string;
  asalKomunitasAtauInstansi: string;
  jadwalShift: string;
  roles: string[];
  aktif: boolean;
  saluranKomunikasi?: string | null;
  jamSiaga?: string | null;
  areaLayananDonatur?: string | null;
  posko: { namaPosko: string } | null;
}

const ROLE_OPTIONS = ["PANITIA", "CONTACT_PERSON", "RELAWAN"] as const;

export default function UsersPage() {
  const { config, user } = useSpl();
  const [users, setUsers] = useState<PetugasItem[]>([]);
  const [shelters, setShelters] = useState<{ id: string; namaPosko: string }[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [exportFrom, setExportFrom] = useState("");
  const [exportTo, setExportTo] = useState("");
  const { loading, refreshing, begin, end } = useHoloLoading();

  const csvEnabled = Boolean(config?.features.csvExport);
  const contactPersonEnabled = Boolean(config?.features.contactPerson);
  const isPanitia = Boolean(user?.roles.includes("PANITIA"));

  const [form, setForm] = useState({
    namaLengkap: "",
    email: "",
    password: "",
    nomorTelepon: "",
    asalKomunitasAtauInstansi: "",
    jadwalShift: "Siaga 24 Jam",
    roles: ["RELAWAN"] as string[],
    poskoId: "",
    saluranKomunikasi: "",
    jamSiaga: "",
    areaLayananDonatur: "",
  });

  const availableRoles = ROLE_OPTIONS.filter(
    (r) => r !== "CONTACT_PERSON" || contactPersonEnabled
  );

  const load = async () => {
    begin();
    try {
      const res = await fetch("/api/users");
      if (res.ok) {
        const d = await res.json();
        setUsers(d.users ?? []);
      }
    } finally {
      end();
    }
  };

  useEffect(() => {
    if (isPanitia) {
      load();
      fetch("/api/shelters")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => setShelters(d?.shelters ?? []))
        .catch(() => null);
    } else {
      end();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPanitia]);

  const toggleRole = (role: string) => {
    setForm((p) => ({
      ...p,
      roles: p.roles.includes(role) ? p.roles.filter((r) => r !== role) : [...p.roles, role],
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.roles.length === 0) {
      setError("Pilih minimal satu peran petugas.");
      return;
    }
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        poskoId: form.poskoId || undefined,
        saluranKomunikasi: form.saluranKomunikasi || undefined,
        jamSiaga: form.jamSiaga || undefined,
        areaLayananDonatur: form.areaLayananDonatur || undefined,
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setError(data?.message || "Gagal menambahkan petugas.");
      return;
    }
    setForm({
      namaLengkap: "",
      email: "",
      password: "",
      nomorTelepon: "",
      asalKomunitasAtauInstansi: "",
      jadwalShift: "Siaga 24 Jam",
      roles: ["RELAWAN"],
      poskoId: "",
      saluranKomunikasi: "",
      jamSiaga: "",
      areaLayananDonatur: "",
    });
    setShowForm(false);
    load();
  };

  const toggleActive = async (u: PetugasItem) => {
    setError("");
    const res = await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, aktif: !u.aktif }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.message || "Gagal memperbarui status petugas.");
      return;
    }
    load();
  };

  const exportQuery =
    exportFrom || exportTo
      ? `?${new URLSearchParams({
          ...(exportFrom ? { from: exportFrom } : {}),
          ...(exportTo ? { to: exportTo } : {}),
        }).toString()}`
      : "";

  return (
    <div className="space-y-6">
      <FadeIn className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Petugas Posko & Laporan</h1>
          <p className="text-sm text-slate-400">
            Manajemen akun petugas dan peran operasional posko (FR-USR-01)
          </p>
        </div>

        {isPanitia && (
          <div className="flex flex-wrap items-center gap-2">
            {csvEnabled && (
              <>
                <input
                  type="date"
                  value={exportFrom}
                  onChange={(e) => setExportFrom(e.target.value)}
                  aria-label="Dari tanggal"
                  className="rounded-xl border border-slate-700/70 bg-slate-950/70 px-3 py-2 text-xs"
                />
                <input
                  type="date"
                  value={exportTo}
                  onChange={(e) => setExportTo(e.target.value)}
                  aria-label="Sampai tanggal"
                  className="rounded-xl border border-slate-700/70 bg-slate-950/70 px-3 py-2 text-xs"
                />
                <a
                  href={`/api/reports/export.csv${exportQuery}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-sm font-semibold text-cyan-200 transition hover:border-cyan-300 hover:bg-cyan-500/25"
                >
                  <Download className="h-4 w-4" />
                  Ekspor CSV
                </a>
              </>
            )}
            <button
              onClick={() => {
                setError("");
                setShowForm((v) => !v);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <UserPlus className="h-4 w-4" />
              Tambah Petugas
            </button>
          </div>
        )}
      </FadeIn>

      <HoloScanBar active={refreshing} label="MENYINKRONKAN DATA PETUGAS" />

      {loading && isPanitia ? (
        <HoloLoading
          variant="cards"
          count={6}
          label="MEMUAT DATA PETUGAS"
          sublabel="Mengambil daftar akun petugas dan peran operasional"
        />
      ) : (
        <>
      {error && !showForm && <p className="text-xs text-rose-400">{error}</p>}

      {showForm && isPanitia && (
        <FadeIn>
          <GlassCard hover={false}>
            <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-3">
              <input
                required
                placeholder="Nama Lengkap"
                value={form.namaLengkap}
                onChange={(e) => setForm({ ...form, namaLengkap: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                type="password"
                minLength={6}
                placeholder="Kata Sandi (min. 6 karakter)"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Nomor Telepon"
                value={form.nomorTelepon}
                onChange={(e) => setForm({ ...form, nomorTelepon: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Asal Komunitas / Instansi"
                value={form.asalKomunitasAtauInstansi}
                onChange={(e) =>
                  setForm({ ...form, asalKomunitasAtauInstansi: e.target.value })
                }
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Jadwal Shift"
                value={form.jadwalShift}
                onChange={(e) => setForm({ ...form, jadwalShift: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <select
                value={form.poskoId}
                onChange={(e) => setForm({ ...form, poskoId: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              >
                <option value="">— Tanpa Posko Spesifik —</option>
                {shelters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.namaPosko}
                  </option>
                ))}
              </select>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                {availableRoles.map((r) => (
                  <label key={r} className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                    <input
                      type="checkbox"
                      checked={form.roles.includes(r)}
                      onChange={() => toggleRole(r)}
                      className="h-4 w-4 rounded border-slate-600"
                    />
                    {r}
                  </label>
                ))}
              </div>
              {contactPersonEnabled && form.roles.includes("CONTACT_PERSON") && (
                <>
                  <input
                    placeholder="Saluran Komunikasi (mis. WhatsApp / Hotline)"
                    value={form.saluranKomunikasi}
                    onChange={(e) => setForm({ ...form, saluranKomunikasi: e.target.value })}
                    className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="Jam Siaga (mis. 08:00 - 20:00 WIB)"
                    value={form.jamSiaga}
                    onChange={(e) => setForm({ ...form, jamSiaga: e.target.value })}
                    className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="Area Layanan Donatur"
                    value={form.areaLayananDonatur}
                    onChange={(e) => setForm({ ...form, areaLayananDonatur: e.target.value })}
                    className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
                  />
                </>
              )}
              {error && <p className="sm:col-span-3 text-xs text-rose-400">{error}</p>}
              <button
                type="submit"
                className="sm:col-span-3 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white"
              >
                Simpan Petugas
              </button>
            </form>
          </GlassCard>
        </FadeIn>
      )}

      {!isPanitia ? (
        <GlassCard hover={false}>
          <p className="text-sm text-slate-300">
            Anda masuk sebagai <strong>{user?.roles.join(", ")}</strong>. Daftar akun petugas hanya
            dapat dikelola oleh peran <strong>PANITIA</strong>.
          </p>
        </GlassCard>
      ) : (
        <FadeIn delay={0.08} className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {users.map((u) => (
            <GlassCard key={u.id}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-emerald-500/10 p-2 text-emerald-400">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-100">{u.namaLengkap}</h2>
                    <p className="text-xs text-slate-400">{u.email}</p>
                  </div>
                </div>
                <StatusBadge
                  label={u.aktif ? "Aktif" : "Nonaktif"}
                  tone={u.aktif ? "emerald" : "rose"}
                />
              </div>
              <div className="mt-3 space-y-1 text-xs text-slate-300">
                <p>Instansi: {u.asalKomunitasAtauInstansi}</p>
                <p>Shift: {u.jadwalShift}</p>
                {u.posko && <p>Posko: {u.posko.namaPosko}</p>}
                {contactPersonEnabled && u.roles.includes("CONTACT_PERSON") && (
                  <p className="text-sky-300">
                    Narahubung: {u.saluranKomunikasi || "-"} • {u.jamSiaga || "-"}
                  </p>
                )}
                <div className="flex flex-wrap gap-1 pt-1">
                  {u.roles.map((r) => (
                    <StatusBadge key={r} label={r} tone="blue" />
                  ))}
                </div>
                {u.id !== user?.userId && (
                  <button
                    onClick={() => toggleActive(u)}
                    className="mt-2 inline-flex items-center gap-1 rounded-lg border border-slate-700/70 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-slate-800/60"
                  >
                    <Power className="h-3 w-3" />
                    {u.aktif ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                )}
              </div>
            </GlassCard>
          ))}
          {users.length === 0 && (
            <p className="text-sm text-slate-400">Belum ada data petugas.</p>
          )}
        </FadeIn>
      )}
        </>
      )}
    </div>
  );
}
