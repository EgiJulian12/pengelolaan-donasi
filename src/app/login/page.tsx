"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ArrowLeft, Lock, Mail, Radio, ShieldCheck } from "lucide-react";
import type { ProductConfig } from "@/lib/spl/types";
import { PoskoLogLogo, PoskoLogWordmark } from "@/components/ui/poskolog-logo";

export default function LoginPage() {
  const router = useRouter();
  const [config, setConfig] = useState<ProductConfig | null>(null);
  const [email, setEmail] = useState("panitia@poskolog.id");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Akun demo yang tersedia pada data seed
  const demoAccounts = [
    { label: "Panitia", email: "panitia@poskolog.id", peran: "Akses penuh operasional" },
    { label: "Narahubung", email: "cp@poskolog.id", peran: "ContactPerson & donasi" },
    { label: "Relawan", email: "relawan@poskolog.id", peran: "Pengungsi & distribusi" },
  ];

  useEffect(() => {
    fetch("/api/config")
      .then((r) => (r.ok ? r.json() : null))
      .then(setConfig)
      .catch(() => null);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Gagal login.");
        return;
      }
      router.push("/dashboard");
    } catch {
      setError("Terjadi kesalahan koneksi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#0B1120] p-4 text-slate-100 sm:p-8">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-mono text-xs text-slate-300 transition hover:text-cyan-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Peta Radar Bencana
        </Link>
        <span className="font-mono text-xs text-slate-400">
          SPL // {config?.id ?? "posko-terpadu"}
        </span>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mx-auto my-10 w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/90 p-7 shadow-2xl backdrop-blur-md sm:p-9"
      >
        <div className="mb-6 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/35 bg-[#071324] shadow-[0_0_22px_rgba(34,211,238,0.24)]">
              <PoskoLogLogo className="h-8 w-8" />
            </div>
            <div>
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest text-amber-400">
                <Radio className="h-3.5 w-3.5" />
                Otorisasi Petugas Terpadu
              </div>
              <h1 className="mt-1 text-2xl font-bold text-white">
                Masuk ke <PoskoLogWordmark />
              </h1>
            </div>
          </div>
          <p className="mt-2.5 text-xs text-slate-400">
            Satu akun terpadu untuk operasional Panitia, ContactPerson, dan Relawan posko.
          </p>
        </div>

        <div className="mb-5 rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold text-cyan-400">
              AKUN PETUGAS DEMO
            </span>
            <span className="font-mono text-[10px] text-slate-500">
              sandi: password123
            </span>
          </div>
          <div className="mt-2.5 grid gap-1.5">
            {demoAccounts.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword("password123");
                  setError("");
                }}
                className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left transition ${
                  email === acc.email
                    ? "border-amber-400/60 bg-amber-500/10"
                    : "border-slate-800 bg-slate-900/60 hover:border-cyan-500/50"
                }`}
              >
                <span>
                  <span className="block font-mono text-[11px] font-bold text-slate-200">
                    {acc.email}
                  </span>
                  <span className="block text-[10px] text-slate-500">
                    {acc.label} • {acc.peran}
                  </span>
                </span>
                <span className="rounded-md bg-amber-500 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-950">
                  Isi
                </span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block font-mono text-[11px] font-bold uppercase text-slate-300">
              Email Petugas
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3 text-sm text-white outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[11px] font-bold uppercase text-slate-300">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3 text-sm text-white outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{loading ? "Memverifikasi..." : "Masuk Posko"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </motion.div>

      <div className="border-t border-slate-800/80 pt-4 text-center font-mono text-[11px] text-slate-500">
        POSKOLOG COMMAND RADAR // EGI JULIAN • AHMAD FAWAZI • AKMAL NURSALIM
      </div>
    </div>
  );
}
