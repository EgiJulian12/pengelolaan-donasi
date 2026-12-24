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
  Layers,
} from "lucide-react";
import { useSpl } from "@/components/spl-provider";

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
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
          <p className="text-sm font-medium text-slate-500">{dict.common.loading}</p>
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
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-sm">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900">PoskoLog</h1>
            <p className="text-[11px] font-medium text-emerald-700">
              {config?.id ?? "posko-terpadu"}
            </p>
          </div>
        </div>

        {/* SPL Active Variant Banner */}
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
            {dict.common.activeProduct}
          </p>
          <p className="mt-0.5 text-xs font-semibold text-slate-800">{config?.name}</p>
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
                  active ? "text-emerald-800" : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="activeNavPill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-emerald-50 border border-emerald-200/70"
                  />
                )}
                <Icon className={`relative z-10 h-4 w-4 ${active ? "text-emerald-600" : "text-slate-400"}`} />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}

          {f?.publicPortal && (
            <Link
              href="/portal"
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sky-700 transition hover:bg-sky-50"
            >
              <Globe className="h-4 w-4 text-sky-500" />
              <span>{dict.nav.publicPortal}</span>
            </Link>
          )}
        </nav>
      </div>

      {/* User Footer */}
      <div className="border-t border-slate-100 pt-4">
        <div className="mb-3 px-2">
          <p className="truncate text-sm font-semibold text-slate-800">{user.namaLengkap}</p>
          <p className="truncate text-xs text-slate-500">{user.roles.join(" • ")}</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
        >
          <LogOut className="h-4 w-4" />
          <span>{dict.common.logout}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50/70">
      {/* Desktop Sidebar */}
      <aside className="hidden w-68 shrink-0 border-r border-slate-200/80 bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{SidebarContent}</div>
      </aside>

      {/* Mobile Header + Drawer */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Layers className="h-4 w-4" />
            </div>
            <span className="font-bold text-slate-900">PoskoLog</span>
          </div>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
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
              className="fixed inset-y-0 left-0 z-40 w-68 border-r border-slate-200 bg-white shadow-xl lg:hidden"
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
