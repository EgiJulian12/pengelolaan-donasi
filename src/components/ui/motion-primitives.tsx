"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import React from "react";

export function FadeIn({
  children,
  delay = 0,
  className = "",
  ...props
}: HTMLMotionProps<"div"> & { delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function GlassCard({
  children,
  className = "",
  hover = true,
}: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <motion.div
      whileHover={hover ? { y: -2, transition: { duration: 0.18 } } : undefined}
      className={`holo-card rounded-2xl border border-cyan-500/20 bg-slate-900/70 p-5 shadow-[0_10px_40px_rgba(0,0,0,0.35)] backdrop-blur-xl transition-all ${
        hover
          ? "hover:border-cyan-400/45 hover:shadow-[0_0_34px_rgba(56,189,248,0.14)]"
          : ""
      } ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function StatusBadge({
  label,
  tone = "slate",
}: {
  label: string;
  tone?: "emerald" | "amber" | "rose" | "blue" | "slate" | "purple";
}) {
  const styles = {
    emerald: "bg-emerald-500/15 text-emerald-300 border-emerald-400/40",
    amber: "bg-amber-500/15 text-amber-300 border-amber-400/40",
    rose: "bg-rose-500/15 text-rose-300 border-rose-400/40",
    blue: "bg-cyan-500/15 text-cyan-300 border-cyan-400/40",
    purple: "bg-violet-500/15 text-violet-300 border-violet-400/40",
    slate: "bg-slate-700/40 text-slate-300 border-slate-600/60",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur-sm ${styles[tone]}`}
    >
      {label}
    </span>
  );
}
