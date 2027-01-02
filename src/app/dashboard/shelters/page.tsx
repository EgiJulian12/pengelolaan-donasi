"use client";

import React, { useEffect, useState } from "react";
import { MapPin, Plus, Pencil } from "lucide-react";
import { useSpl } from "@/components/spl-provider";
import { FadeIn, GlassCard, StatusBadge } from "@/components/ui/motion-primitives";
import { HoloLoading, HoloScanBar, useHoloLoading } from "@/components/ui/holo-loader";

interface Disaster {
  id: string;
  namaKejadian: string;
  jenisBencana: string;
  tanggalMulai: string;
  tingkatKeparahan: string;
  wilayah: {
    wilayah: {
      id: string;
      namaWilayah: string;
      kecamatan: string;
      kabupatenKota: string;
      provinsi: string;
      kondisiAksesJalan: string;
    };
  }[];
}

interface Shelter {
  id: string;
  namaPosko: string;
  alamatLokasi: string;
  kapasitasTampung: number;
  statusOperasional: string;
  namaBank: string | null;
  nomorRekening: string | null;
  namaPemilikRekening: string | null;
  bencana: { id: string; namaKejadian: string; jenisBencana: string; tingkatKeparahan: string };
  wilayah: { id: string; namaWilayah: string; kabupatenKota: string; kondisiAksesJalan: string };
  _count: { pengungsi: number; stok: number; donasi: number };
}

export default function SheltersPage() {
  const { config, user } = useSpl();
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [disasters, setDisasters] = useState<Disaster[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showDisasterForm, setShowDisasterForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [namaPosko, setNamaPosko] = useState("");
  const [alamatLokasi, setAlamatLokasi] = useState("");
  const [kapasitas, setKapasitas] = useState(150);
  const [selectedDisasterId, setSelectedDisasterId] = useState("");
  const [selectedWilayahId, setSelectedWilayahId] = useState("");
  const [editStatus, setEditStatus] = useState("AKTIF");
  const [editKapasitas, setEditKapasitas] = useState(150);
  const [editBank, setEditBank] = useState("");
  const [editNorek, setEditNorek] = useState("");
  const [editPemilik, setEditPemilik] = useState("");
  const [error, setError] = useState("");
  const { loading, refreshing, begin, end } = useHoloLoading();

  const [disasterForm, setDisasterForm] = useState({
    namaKejadian: "",
    jenisBencana: "Banjir",
    tanggalMulai: new Date().toISOString().slice(0, 10),
    tingkatKeparahan: "TINGGI",
    namaWilayah: "",
    kecamatan: "",
    kabupatenKota: "",
    provinsi: "Jawa Barat",
    kondisiAksesJalan: "",
  });

  const load = async () => {
    begin();
    try {
      const [sRes, dRes] = await Promise.all([fetch("/api/shelters"), fetch("/api/disasters")]);
      if (sRes.ok) {
        const data = await sRes.json();
        setShelters(data.shelters ?? []);
      }
      if (dRes.ok) {
        const data = await dRes.json();
        setDisasters(data.disasters ?? []);
      }
    } finally {
      end();
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isMulti = config?.features.shelterScale === "MULTI";
  const isPanitia = user?.roles.includes("PANITIA");

  const allWilayah = disasters.flatMap((d) =>
    d.wilayah.map((w) => ({ ...w.wilayah, bencanaId: d.id, bencanaNama: d.namaKejadian }))
  );
  const wilayahOptions = selectedDisasterId
    ? allWilayah.filter((w) => w.bencanaId === selectedDisasterId)
    : allWilayah;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const bencanaId = selectedDisasterId || disasters[0]?.id;
    const wilayahId =
      selectedWilayahId ||
      wilayahOptions.find((w) => w.bencanaId === bencanaId)?.id ||
      wilayahOptions[0]?.id;
    if (!bencanaId || !wilayahId) {
      setError("Data bencana/wilayah belum tersedia. Tambahkan data bencana terlebih dahulu.");
      return;
    }
    const res = await fetch("/api/shelters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        namaPosko,
        alamatLokasi,
        kapasitasTampung: Number(kapasitas),
        bencanaId,
        wilayahId,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.message || "Gagal menambah posko.");
      return;
    }
    setNamaPosko("");
    setAlamatLokasi("");
    setShowForm(false);
    load();
  };

  const openEdit = (s: Shelter) => {
    setEditingId(s.id);
    setEditStatus(s.statusOperasional);
    setEditKapasitas(s.kapasitasTampung);
    setEditBank(s.namaBank ?? "");
    setEditNorek(s.nomorRekening ?? "");
    setEditPemilik(s.namaPemilikRekening ?? "");
    setError("");
  };

  const handleUpdateShelter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setError("");
    const res = await fetch("/api/shelters", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingId,
        statusOperasional: editStatus,
        kapasitasTampung: Number(editKapasitas),
        namaBank: editBank,
        nomorRekening: editNorek,
        namaPemilikRekening: editPemilik,
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setError(data?.message || "Gagal memperbarui posko.");
      return;
    }
    setEditingId(null);
    load();
  };

  const handleCreateDisaster = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/disasters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        namaKejadian: disasterForm.namaKejadian,
        jenisBencana: disasterForm.jenisBencana,
        tanggalMulai: disasterForm.tanggalMulai,
        tingkatKeparahan: disasterForm.tingkatKeparahan,
        wilayah: {
          namaWilayah: disasterForm.namaWilayah,
          kecamatan: disasterForm.kecamatan,
          kabupatenKota: disasterForm.kabupatenKota,
          provinsi: disasterForm.provinsi,
          kondisiAksesJalan: disasterForm.kondisiAksesJalan,
        },
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setError(data?.message || "Gagal menambahkan data bencana.");
      return;
    }
    setDisasterForm({
      ...disasterForm,
      namaKejadian: "",
      namaWilayah: "",
      kecamatan: "",
      kabupatenKota: "",
      kondisiAksesJalan: "",
    });
    setShowDisasterForm(false);
    load();
  };

  return (
    <div className="space-y-6">
      <FadeIn className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Bencana & Posko Pengungsian</h1>
          <p className="text-sm text-slate-400">
            {isMulti
              ? "Mode Multi-Posko aktif: Anda dapat mengelola beberapa posko sekaligus (FR-POS-03)."
              : "Mode Posko Tunggal aktif: Sistem mengelola satu posko utama (FR-POS-02)."}
          </p>
        </div>

        {isPanitia && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setError("");
                setShowDisasterForm((v) => !v);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/70 bg-slate-950/70 px-4 py-2.5 text-sm font-semibold text-slate-200 shadow-sm transition hover:bg-slate-800/60"
            >
              <Plus className="h-4 w-4" />
              Tambah Bencana
            </button>
            {isMulti && (
              <button
                onClick={() => setShowForm(!showForm)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                Tambah Posko
              </button>
            )}
          </div>
        )}
      </FadeIn>

      <HoloScanBar active={refreshing} label="MENYINKRONKAN DATA POSKO" />

      {loading ? (
        <HoloLoading
          variant="cards"
          count={4}
          label="MEMUAT DATA BENCANA & POSKO"
          sublabel="Mengambil daftar posko pengungsian dan wilayah terdampak"
        />
      ) : (
        <>
      {showDisasterForm && (
        <FadeIn>
          <GlassCard hover={false}>
            <form onSubmit={handleCreateDisaster} className="grid gap-3 sm:grid-cols-3">
              <p className="sm:col-span-3 text-xs font-semibold text-emerald-300">
                Data Bencana & Wilayah Terdampak
              </p>
              <input
                required
                placeholder="Nama Kejadian Bencana"
                value={disasterForm.namaKejadian}
                onChange={(e) =>
                  setDisasterForm({ ...disasterForm, namaKejadian: e.target.value })
                }
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Jenis Bencana"
                value={disasterForm.jenisBencana}
                onChange={(e) => setDisasterForm({ ...disasterForm, jenisBencana: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                type="date"
                value={disasterForm.tanggalMulai}
                onChange={(e) =>
                  setDisasterForm({ ...disasterForm, tanggalMulai: e.target.value })
                }
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <select
                value={disasterForm.tingkatKeparahan}
                onChange={(e) =>
                  setDisasterForm({ ...disasterForm, tingkatKeparahan: e.target.value })
                }
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              >
                <option value="RENDAH">Keparahan: RENDAH</option>
                <option value="SEDANG">Keparahan: SEDANG</option>
                <option value="TINGGI">Keparahan: TINGGI</option>
                <option value="KRITIS">Keparahan: KRITIS</option>
              </select>
              <input
                required
                placeholder="Nama Wilayah"
                value={disasterForm.namaWilayah}
                onChange={(e) => setDisasterForm({ ...disasterForm, namaWilayah: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Kecamatan"
                value={disasterForm.kecamatan}
                onChange={(e) => setDisasterForm({ ...disasterForm, kecamatan: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Kabupaten / Kota"
                value={disasterForm.kabupatenKota}
                onChange={(e) =>
                  setDisasterForm({ ...disasterForm, kabupatenKota: e.target.value })
                }
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Provinsi"
                value={disasterForm.provinsi}
                onChange={(e) => setDisasterForm({ ...disasterForm, provinsi: e.target.value })}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Kondisi Akses Jalan"
                value={disasterForm.kondisiAksesJalan}
                onChange={(e) =>
                  setDisasterForm({ ...disasterForm, kondisiAksesJalan: e.target.value })
                }
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white sm:col-span-3"
              >
                Simpan Bencana & Wilayah
              </button>
              {error && <p className="sm:col-span-3 text-xs text-rose-400">{error}</p>}
            </form>
          </GlassCard>
        </FadeIn>
      )}

      {showForm && (
        <FadeIn>
          <GlassCard hover={false}>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-3">
              <input
                required
                placeholder="Nama Posko Baru"
                value={namaPosko}
                onChange={(e) => setNamaPosko(e.target.value)}
                className="rounded-xl border border-slate-700/70 px-3.5 py-2 text-sm"
              />
              <input
                required
                placeholder="Alamat Lokasi"
                value={alamatLokasi}
                onChange={(e) => setAlamatLokasi(e.target.value)}
                className="rounded-xl border border-slate-700/70 px-3.5 py-2 text-sm"
              />
              <input
                type="number"
                required
                min={10}
                placeholder="Kapasitas Tampung"
                value={kapasitas}
                onChange={(e) => setKapasitas(Number(e.target.value))}
                className="rounded-xl border border-slate-700/70 px-3.5 py-2 text-sm"
              />
              <select
                value={selectedDisasterId}
                onChange={(e) => {
                  setSelectedDisasterId(e.target.value);
                  setSelectedWilayahId("");
                }}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              >
                <option value="">— Pilih Bencana —</option>
                {disasters.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.namaKejadian}
                  </option>
                ))}
              </select>
              <select
                value={selectedWilayahId}
                onChange={(e) => setSelectedWilayahId(e.target.value)}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-sm"
              >
                <option value="">— Pilih Wilayah —</option>
                {wilayahOptions.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.namaWilayah} ({w.kabupatenKota})
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Simpan Posko
              </button>
              {error && <p className="col-span-full text-xs text-rose-400">{error}</p>}
            </form>
          </GlassCard>
        </FadeIn>
      )}

      {error && !showForm && !showDisasterForm && <p className="text-xs text-rose-400">{error}</p>}

      <FadeIn delay={0.08} className="grid gap-4 md:grid-cols-2">
        {shelters.map((s) => (
          <GlassCard key={s.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-400">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-100">{s.namaPosko}</h2>
                  <p className="text-xs text-slate-400">{s.alamatLokasi}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge
                  label={s.statusOperasional}
                  tone={s.statusOperasional === "AKTIF" ? "emerald" : "amber"}
                />
                {isPanitia && (
                  <button
                    onClick={() => openEdit(s)}
                    aria-label="Ubah status posko"
                    className="rounded-lg border border-slate-700/70 p-1.5 text-slate-400 hover:bg-slate-800/60"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {editingId === s.id && (
              <form
                onSubmit={handleUpdateShelter}
                className="mt-3 grid gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 sm:grid-cols-3"
              >
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="rounded-lg border border-slate-700/70 bg-slate-950/70 px-2.5 py-1.5 text-xs"
                >
                  <option value="AKTIF">AKTIF</option>
                  <option value="PENUH">PENUH</option>
                  <option value="TUTUP">TUTUP</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={editKapasitas}
                  onChange={(e) => setEditKapasitas(Number(e.target.value))}
                  className="rounded-lg border border-slate-700/70 bg-slate-950/70 px-2.5 py-1.5 text-xs"
                />
                <div className="flex gap-1.5">
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Simpan
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="rounded-lg border border-slate-700/70 bg-slate-950/70 px-3 py-1.5 text-xs font-semibold text-slate-300"
                  >
                    Batal
                  </button>
                </div>
                <div className="sm:col-span-3 mt-1 border-t border-emerald-500/30 pt-2">
                  <p className="mb-1.5 text-[11px] font-semibold text-emerald-200">
                    Rekening Tujuan Transfer Donasi Uang
                  </p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <input
                      placeholder="Nama Bank (mis. BNI, BRI, BCA)"
                      value={editBank}
                      onChange={(e) => setEditBank(e.target.value)}
                      className="rounded-lg border border-slate-700/70 bg-slate-950/70 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      placeholder="Nomor Rekening"
                      value={editNorek}
                      onChange={(e) => setEditNorek(e.target.value)}
                      className="rounded-lg border border-slate-700/70 bg-slate-950/70 px-2.5 py-1.5 font-mono text-xs"
                    />
                    <input
                      placeholder="Atas Nama"
                      value={editPemilik}
                      onChange={(e) => setEditPemilik(e.target.value)}
                      className="rounded-lg border border-slate-700/70 bg-slate-950/70 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              </form>
            )}

            <div className="mt-4 space-y-1.5 rounded-xl bg-slate-950/50 p-3 text-xs text-slate-300">
              <p>
                <strong>Bencana:</strong> {s.bencana.namaKejadian} ({s.bencana.tingkatKeparahan})
              </p>
              <p>
                <strong>Wilayah:</strong> {s.wilayah.namaWilayah} — {s.wilayah.kondisiAksesJalan}
              </p>
              <p>
                <strong>Rekening Donasi:</strong>{" "}
                {s.nomorRekening
                  ? `${s.namaBank ?? "-"} ${s.nomorRekening}${s.namaPemilikRekening ? ` a.n. ${s.namaPemilikRekening}` : ""}`
                  : "Belum diatur (belum tampil di form donasi uang publik)"}
              </p>
              <p>
                <strong>Statistik:</strong> {s._count.pengungsi}/{s.kapasitasTampung} Pengungsi •{" "}
                {s._count.stok} Jenis Stok • {s._count.donasi} Donasi
              </p>
            </div>
          </GlassCard>
        ))}
        {shelters.length === 0 && (
          <p className="text-sm text-slate-400">Belum ada data posko.</p>
        )}
      </FadeIn>

      {disasters.length > 0 && (
        <FadeIn delay={0.12}>
          <GlassCard hover={false}>
            <h2 className="mb-3 text-sm font-bold text-slate-100">Daftar Bencana & Wilayah</h2>
            <div className="space-y-2.5">
              {disasters.map((d) => (
                <div
                  key={d.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-300"
                >
                  <p className="text-sm font-semibold text-slate-100">
                    {d.namaKejadian}{" "}
                    <span className="font-normal text-slate-400">
                      • {d.jenisBencana} • {d.tingkatKeparahan}
                    </span>
                  </p>
                  <p className="mt-1">
                    Wilayah terdampak:{" "}
                    {d.wilayah.map((w) => `${w.wilayah.namaWilayah} (${w.wilayah.kabupatenKota})`).join(", ") ||
                      "—"}
                  </p>
                </div>
              ))}
            </div>
          </GlassCard>
        </FadeIn>
      )}
        </>
      )}
    </div>
  );
}
