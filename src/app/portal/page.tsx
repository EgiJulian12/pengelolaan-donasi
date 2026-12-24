"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Globe,
  HeartHandshake,
  PackageCheck,
  ShieldAlert,
  PhoneCall,
  Clock,
  MapPin,
  CheckCircle2,
  Send,
} from "lucide-react";
import { FadeIn, GlassCard, StatusBadge } from "@/components/ui/motion-primitives";

interface OverviewData {
  shelters: {
    id: string;
    namaPosko: string;
    alamatLokasi: string;
    kapasitasTampung: number;
    statusOperasional: string;
    _count: { pengungsi: number };
  }[];
  urgentNeeds: {
    id: string;
    jumlahDibutuhkan: number;
    tingkatPrioritas: string;
    statusPemenuhan: string;
    barangLogistik: { namaBarang: string; satuanDasar: string };
    posko: { namaPosko: string };
  }[];
  catalog: { id: string; namaBarang: string; kategoriBarang: string; satuanDasar: string }[];
  contactPersons: {
    id: string;
    namaLengkap: string;
    saluranKomunikasi: string | null;
    jamSiaga: string | null;
    areaLayananDonatur: string | null;
    posko: { id: string; namaPosko: string } | null;
  }[];
  transparency: {
    totalBarangDiterima: number;
    totalDonasiUang: number;
    totalUnitDisalurkan: number;
  };
  features?: { cashDonation: boolean; needsAssessment: boolean };
}

export default function PublicPortalPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [disabled, setDisabled] = useState(false);
  const [selectedShelter, setSelectedShelter] = useState("");
  const [form, setForm] = useState({
    namaDonatur: "",
    nomorKontak: "",
    alamatAsal: "",
    jenisDonasi: "BARANG" as "BARANG" | "UANG",
    barangLogistikId: "",
    jumlahBarang: 1,
    nominalUang: 100000,
    catatanPenerimaan: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");

  useEffect(() => {
    fetch("/api/public/overview")
      .then(async (res) => {
        if (res.status === 404) {
          setDisabled(true);
          return;
        }
        if (res.ok) {
          const d: OverviewData = await res.json();
          setData(d);
          if (d.shelters[0]?.id) setSelectedShelter(d.shelters[0].id);
          if (d.catalog[0]?.id) setForm((f) => ({ ...f, barangLogistikId: d.catalog[0].id }));
        }
      })
      .catch(() => setDisabled(true));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setReceipt("");
    if (!selectedShelter) {
      setError("Pilih posko tujuan donasi.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/public/donate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          poskoId: selectedShelter,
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
        setError(resData?.message || "Gagal mengirim donasi.");
        return;
      }
      setReceipt(resData?.receiptNo || "-");
      setForm((f) => ({
        ...f,
        namaDonatur: "",
        nomorKontak: "",
        alamatAsal: "",
        catatanPenerimaan: "",
        jumlahBarang: 1,
        nominalUang: 100000,
      }));
    } catch {
      setError("Terjadi kesalahan koneksi. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  if (disabled) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <ShieldAlert className="mb-3 h-10 w-10 text-amber-500" />
        <h1 className="text-lg font-bold text-slate-900">Portal Transparansi Tidak Aktif</h1>
        <p className="mt-1 text-sm text-slate-600">
          Varian produk yang berjalan saat ini tidak mengaktifkan fitur Portal Transparansi Publik.
        </p>
        <Link href="/" className="mt-4 text-sm font-semibold text-emerald-600 hover:underline">
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Portal Transparansi Publik PoskoLog</h1>
              <p className="text-xs text-slate-500">
                Informasi kebutuhan mendesak posko, penyaluran bantuan, dan pengajuan donasi publik
              </p>
            </div>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Beranda
          </Link>
        </div>

        <FadeIn className="grid gap-4 sm:grid-cols-3">
          <GlassCard>
            <div className="flex items-center gap-3">
              <PackageCheck className="h-8 w-8 text-emerald-600" />
              <div>
                <p className="text-xs text-slate-500">Total Barang Diterima</p>
                <p className="text-2xl font-bold text-slate-900">
                  {data?.transparency.totalBarangDiterima ?? 0} unit
                </p>
              </div>
            </div>
          </GlassCard>
          <GlassCard>
            <div className="flex items-center gap-3">
              <HeartHandshake className="h-8 w-8 text-sky-600" />
              <div>
                <p className="text-xs text-slate-500">Total Donasi Dana</p>
                <p className="text-2xl font-bold text-slate-900">
                  Rp{(data?.transparency.totalDonasiUang ?? 0).toLocaleString("id-ID")}
                </p>
              </div>
            </div>
          </GlassCard>
          <GlassCard>
            <div className="flex items-center gap-3">
              <Globe className="h-8 w-8 text-violet-600" />
              <div>
                <p className="text-xs text-slate-500">Bantuan Tersalurkan</p>
                <p className="text-2xl font-bold text-slate-900">
                  {data?.transparency.totalUnitDisalurkan ?? 0} unit
                </p>
              </div>
            </div>
          </GlassCard>
        </FadeIn>

        <FadeIn delay={0.1} className="grid gap-6 lg:grid-cols-2">
          <GlassCard hover={false}>
            <h2 className="mb-3 text-base font-bold text-slate-900">Kebutuhan Mendesak Posko</h2>
            <div className="space-y-2.5">
              {data?.urgentNeeds.length ? (
                data.urgentNeeds.map((n) => (
                  <div
                    key={n.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        {n.barangLogistik.namaBarang}
                      </p>
                      <p className="text-xs text-slate-500">
                        {n.posko.namaPosko} • Butuh {n.jumlahDibutuhkan}{" "}
                        {n.barangLogistik.satuanDasar}
                      </p>
                    </div>
                    <StatusBadge
                      label={n.tingkatPrioritas}
                      tone={n.tingkatPrioritas === "KRITIS" ? "rose" : "amber"}
                    />
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">Semua kebutuhan saat ini terpenuhi.</p>
              )}
            </div>
          </GlassCard>

          <GlassCard hover={false}>
            <h2 className="mb-3 text-base font-bold text-slate-900">Status Posko Pengungsian</h2>
            <div className="space-y-2.5">
              {data?.shelters.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{s.namaPosko}</p>
                    <p className="text-xs text-slate-500">
                      {s.alamatLokasi} • {s._count.pengungsi}/{s.kapasitasTampung} pengungsi
                    </p>
                  </div>
                  <StatusBadge
                    label={s.statusOperasional}
                    tone={s.statusOperasional === "AKTIF" ? "emerald" : "amber"}
                  />
                </div>
              ))}
            </div>
          </GlassCard>
        </FadeIn>

        {data && data.contactPersons.length > 0 && (
          <FadeIn delay={0.15}>
            <GlassCard hover={false}>
              <h2 className="mb-3 text-base font-bold text-slate-900">Narahubung Donatur</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {data.contactPersons.map((cp) => (
                  <div
                    key={cp.id}
                    className="rounded-xl border border-sky-100 bg-sky-50/60 p-3 text-xs text-slate-600"
                  >
                    <p className="text-sm font-semibold text-slate-800">{cp.namaLengkap}</p>
                    {cp.posko && (
                      <p className="mt-1 flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-sky-600" />
                        {cp.posko.namaPosko}
                      </p>
                    )}
                    {cp.saluranKomunikasi && (
                      <p className="mt-1 flex items-center gap-1.5">
                        <PhoneCall className="h-3.5 w-3.5 text-sky-600" />
                        {cp.saluranKomunikasi}
                      </p>
                    )}
                    {cp.jamSiaga && (
                      <p className="mt-1 flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-sky-600" />
                        {cp.jamSiaga}
                      </p>
                    )}
                    {cp.areaLayananDonatur && (
                      <p className="mt-1">Area layanan: {cp.areaLayananDonatur}</p>
                    )}
                  </div>
                ))}
              </div>
            </GlassCard>
          </FadeIn>
        )}

        {data && (
          <FadeIn delay={0.2}>
            <GlassCard hover={false}>
              <h2 className="mb-1 flex items-center gap-2 text-base font-bold text-slate-900">
                <Send className="h-4 w-4 text-emerald-600" />
                Ajukan Donasi ke Posko
              </h2>
              <p className="mb-4 text-xs text-slate-500">
                Isi formulir berikut untuk mengirim komitmen donasi barang atau dana. Petugas posko
                akan memverifikasi dan mengirimkan nomor tanda terima.
              </p>

              {receipt ? (
                <div className="flex flex-col items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                  <CheckCircle2 className="h-10 w-10 text-emerald-600" />
                  <p className="text-sm font-semibold text-emerald-800">
                    Donasi berhasil diajukan!
                  </p>
                  <p className="text-xs text-emerald-700">
                    Nomor tanda terima Anda: <strong className="font-mono">{receipt}</strong>
                  </p>
                  <button
                    onClick={() => setReceipt("")}
                    className="mt-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Ajukan Donasi Lain
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
                  <select
                    required
                    value={selectedShelter}
                    onChange={(e) => setSelectedShelter(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {data.shelters.map((s) => (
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
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="BARANG">Donasi Barang</option>
                    {data.features?.cashDonation !== false && (
                      <option value="UANG">Donasi Uang</option>
                    )}
                  </select>
                  <input
                    required
                    placeholder="Nama Donatur / Komunitas / Instansi"
                    value={form.namaDonatur}
                    onChange={(e) => setForm({ ...form, namaDonatur: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Nomor WhatsApp / Telepon"
                    value={form.nomorKontak}
                    onChange={(e) => setForm({ ...form, nomorKontak: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Kota / Alamat Asal"
                    value={form.alamatAsal}
                    onChange={(e) => setForm({ ...form, alamatAsal: e.target.value })}
                    className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  {form.jenisDonasi === "BARANG" ? (
                    <>
                      <select
                        required
                        value={form.barangLogistikId}
                        onChange={(e) => setForm({ ...form, barangLogistikId: e.target.value })}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                      >
                        {data.catalog.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.namaBarang} ({c.kategoriBarang})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        required
                        min={1}
                        placeholder="Jumlah Barang"
                        value={form.jumlahBarang}
                        onChange={(e) =>
                          setForm({ ...form, jumlahBarang: Number(e.target.value) })
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                      />
                    </>
                  ) : (
                    <input
                      type="number"
                      required
                      min={1000}
                      placeholder="Nominal Donasi (IDR)"
                      value={form.nominalUang}
                      onChange={(e) =>
                        setForm({ ...form, nominalUang: Number(e.target.value) })
                      }
                      className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm"
                    />
                  )}
                  <textarea
                    required={form.jenisDonasi === "BARANG"}
                    rows={2}
                    placeholder="Rincian / catatan bantuan"
                    value={form.catatanPenerimaan}
                    onChange={(e) => setForm({ ...form, catatanPenerimaan: e.target.value })}
                    className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  {error && (
                    <p className="sm:col-span-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                      {error}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="sm:col-span-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {submitting ? "Mengirim..." : "Kirim Pengajuan Donasi"}
                  </button>
                </form>
              )}
            </GlassCard>
          </FadeIn>
        )}
      </div>
    </div>
  );
}
