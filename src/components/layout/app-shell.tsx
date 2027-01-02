"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  MapPin,
  Users,
  ClipboardList,
  HeartHandshake,
  Package,
  ShoppingCart,
  Truck,
  ShieldCheck,
  Globe,
  LogOut,
  Menu,
  X,
  Radio,
} from "lucide-react";
import { useSpl } from "@/components/spl-provider";
import { PoskoLogLogo, PoskoLogWordmark } from "@/components/ui/poskolog-logo";
import { HoloSpinner } from "@/components/ui/holo-loader";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { config, user, loading, dict } = useSpl();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Redirect ke halaman login lewat effect (bukan saat render)
  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="holo-backdrop flex min-h-screen items-center justify-center p-6">
        <div className="relative flex flex-col items-center gap-4 rounded-3xl border border-cyan-500/25 bg-slate-900/70 px-10 py-8 shadow-[0_0_60px_rgba(56,189,248,0.12)] backdrop-blur-xl">
          <HoloSpinner size={72} />
          <div className="text-center">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-cyan-300">
              <span className="holo-flicker">MEMVERIFIKASI SESI PETUGAS</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">{dict.common.loading}</p>
          </div>
          <div className="h-[2px] w-40 overflow-hidden rounded-full bg-cyan-500/10">
            <div className="holo-progress h-full w-1/2 bg-gradient-to-r from-transparent via-cyan-300 to-transparent" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const f = config?.features;

  const navItems = [
    { href: "/dashboard", label: dict.nav.dashboard, icon: LayoutDashboard, show: true },
    { href: "/dashboard/shelters", label: dict.nav.disasters, icon: MapPin, show: true },
    { href: "/dashboard/refugees", label: dict.nav.refugees, icon: Users, show: true },
    {
      href: "/dashboard/needs",
      label: dict.nav.needs,
      icon: ClipboardList,
      show: Boolean(f?.needsAssessment),
    },
    { href: "/dashboard/donations", label: dict.nav.donations, icon: HeartHandshake, show: true },
    { href: "/dashboard/inventory", label: dict.nav.inventory, icon: Package, show: true },
    {
      href: "/dashboard/procurements",
      label: dict.nav.procurements,
      icon: ShoppingCart,
      show: Boolean(f?.procurement),
    },
    { href: "/dashboard/distributions", label: dict.nav.distributions, icon: Truck, show: true },
    { href: "/dashboard/users", label: dict.nav.users, icon: ShieldCheck, show: true },
  ].filter((item) => item.show);

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#070E1E]/95 px-4 py-5">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/35 bg-[#071324] shadow-[0_0_18px_rgba(34,211,238,0.24)]">
            <PoskoLogLogo className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-base leading-tight">
              <PoskoLogWordmark />
            </h1>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
              {config?.id ?? "posko-terpadu"}
            </p>
          </div>
        </div>

        {/* SPL Active Variant Banner */}
        <div className="holo-card rounded-xl border border-cyan-500/25 bg-cyan-500/10 p-3">
          <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300">
            <Radio className="h-3 w-3" />
            {dict.common.activeProduct}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-100">{config?.name}</p>
        </div>

        {/* Navigation */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "text-cyan-100"
                    : "text-slate-400 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="activeNavPill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl border border-cyan-400/40 bg-cyan-500/15 shadow-[0_0_18px_rgba(56,189,248,0.18)]"
                  />
                )}
                <Icon
                  className={`relative z-10 h-4 w-4 ${
                    active ? "text-cyan-300" : "text-slate-500"
                  }`}
                />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}

          {f?.publicPortal && (
            <Link
              href="/portal"
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sky-300 transition hover:bg-sky-500/10 hover:text-sky-200"
            >
              <Globe className="h-4 w-4 text-sky-400" />
              <span>{dict.nav.publicPortal}</span>
            </Link>
          )}
        </nav>
      </div>

      {/* User Footer */}
      <div className="border-t border-slate-800 pt-4">
        <div className="mb-3 px-2">
          <p className="truncate text-sm font-semibold text-slate-100">{user.namaLengkap}</p>
          <p className="truncate font-mono text-[10px] uppercase tracking-wider text-cyan-400/80">
            {user.roles.join(" • ")}
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-300 transition hover:bg-rose-500/10 hover:text-rose-200"
        >
          <LogOut className="h-4 w-4" />
          <span>{dict.common.logout}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="holo-dashboard holo-backdrop flex min-h-screen text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-68 shrink-0 border-r border-cyan-500/20 bg-[#070E1E]/80 backdrop-blur-xl lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{SidebarContent}</div>
      </aside>

      {/* Mobile Header + Drawer */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-cyan-500/20 bg-[#060B16]/85 px-4 py-3 backdrop-blur-xl lg:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-400/35 bg-[#071324] shadow-[0_0_12px_rgba(34,211,238,0.2)]">
              <PoskoLogLogo className="h-6 w-6" />
            </div>
            <PoskoLogWordmark className="text-base" />
          </div>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg p-2 text-cyan-200 hover:bg-cyan-500/10"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, x: -260 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -260 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-y-0 left-0 z-40 w-68 border-r border-cyan-500/25 bg-[#070E1E] shadow-2xl shadow-cyan-500/10 lg:hidden"
            >
              {SidebarContent}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
