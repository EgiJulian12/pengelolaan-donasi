"use client";

import React, { useRef, useState } from "react";

/**
 * State loading dua tingkat:
 * - `loading`    : muatan pertama (tampilkan skeleton hologram penuh)
 * - `refreshing` : muatan ulang setelah data pernah tampil (tampilkan scan bar)
 */
export function useHoloLoading() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const hasLoadedRef = useRef(false);

  const begin = () => {
    if (hasLoadedRef.current) setRefreshing(true);
    else setLoading(true);
  };

  const end = () => {
    hasLoadedRef.current = true;
    setLoading(false);
    setRefreshing(false);
  };

  return { loading, refreshing, begin, end };
}

/** Radar hologram berputar — dipakai di tombol, panel, dan layar tunggu. */
export function HoloSpinner({
  size = 48,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {/* Lingkaran luar putus-putus */}
      <span
        className="absolute inset-0 rounded-full border border-dashed border-cyan-400/50"
        style={{ animation: "holo-ring-spin 7s linear infinite" }}
      />
      {/* Busur radar berputar */}
      <span
        className="absolute inset-[12%] rounded-full"
        style={{
          background:
            "conic-gradient(from 0deg, rgba(56,189,248,0.85) 0deg, rgba(56,189,248,0.25) 70deg, transparent 140deg, transparent 360deg)",
          animation: "holo-ring-spin 1.5s linear infinite",
        }}
      />
      {/* Cincin dalam berputar balik */}
      <span
        className="absolute inset-[24%] rounded-full border border-cyan-300/40 border-t-transparent"
        style={{ animation: "holo-ring-spin-rev 2.4s linear infinite" }}
      />
      {/* Inti berdenyut */}
      <span
        className="h-[22%] w-[22%] rounded-full bg-cyan-300 shadow-[0_0_12px_#22d3ee]"
        style={{ animation: "holo-core-pulse 1.4s ease-in-out infinite" }}
      />
    </span>
  );
}

/** Bar progres scan tipis di bagian atas halaman saat data dimuat ulang. */
export function HoloScanBar({
  active,
  label = "SINKRONISASI DATA",
}: {
  active: boolean;
  label?: string;
}) {
  if (!active) return null;
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] overflow-hidden bg-cyan-500/10">
        <div className="holo-progress h-full w-1/3 bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_14px_#22d3ee]" />
      </div>
      <div className="pointer-events-none fixed right-4 top-4 z-[70] flex items-center gap-2 rounded-full border border-cyan-400/40 bg-slate-950/90 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300 shadow-[0_0_22px_rgba(56,189,248,0.28)] backdrop-blur-md">
        <HoloSpinner size={14} />
        <span className="holo-flicker">{label}...</span>
      </div>
    </>
  );
}

export function HoloSkeleton({
  className = "",
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return <div className={`holo-skeleton rounded-lg ${className}`} style={style} />;
}

function LoaderHeader({ label, sublabel }: { label: string; sublabel?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-2 text-center">
      <div className="relative">
        <HoloSpinner size={56} />
        <span className="pointer-events-none absolute -inset-3 rounded-full border border-cyan-500/15" />
      </div>
      <div>
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-300">
          <span className="holo-flicker">{label}</span>
          <span className="inline-flex w-6 justify-start">
            <span className="holo-dot ml-0.5">.</span>
            <span className="holo-dot" style={{ animationDelay: "0.15s" }}>
              .
            </span>
            <span className="holo-dot" style={{ animationDelay: "0.3s" }}>
              .
            </span>
          </span>
        </p>
        {sublabel && <p className="mt-1 text-[11px] text-slate-500">{sublabel}</p>}
      </div>
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="holo-card relative overflow-hidden rounded-2xl border border-cyan-500/15 bg-slate-900/60 p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2.5">
          <HoloSkeleton className="h-2.5 w-20" />
          <HoloSkeleton className="h-6 w-32" />
          <HoloSkeleton className="h-2.5 w-24" />
        </div>
        <HoloSkeleton className="h-10 w-10 rounded-xl" />
      </div>
    </div>
  );
}

function RowSkeleton() {
  return (
    <div className="holo-card relative overflow-hidden rounded-2xl border border-cyan-500/15 bg-slate-900/60 p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-1 items-center gap-3">
          <HoloSkeleton className="h-10 w-10 rounded-xl" />
          <div className="flex-1 space-y-2">
            <HoloSkeleton className="h-3 w-1/2 min-w-[140px]" />
            <HoloSkeleton className="h-2.5 w-1/3 min-w-[90px]" />
          </div>
        </div>
        <HoloSkeleton className="h-6 w-20 rounded-full" />
      </div>
    </div>
  );
}

function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="holo-card relative overflow-hidden rounded-2xl border border-cyan-500/15 bg-slate-900/60">
      <div className="flex items-center gap-4 border-b border-slate-800 px-4 py-3">
        <HoloSkeleton className="h-3 w-24" />
        <HoloSkeleton className="h-3 w-16" />
        <HoloSkeleton className="h-3 w-20" />
        <HoloSkeleton className="ml-auto h-3 w-14" />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-4 border-b border-slate-800/70 px-4 py-3.5 last:border-b-0"
        >
          <div className="flex-1 space-y-1.5">
            <HoloSkeleton className="h-3 w-1/3 min-w-[120px]" />
            <HoloSkeleton className="h-2 w-24" />
          </div>
          <HoloSkeleton className="h-3 w-20" />
          <HoloSkeleton className="h-3 w-24" />
          <HoloSkeleton className="h-6 w-16 rounded-lg" />
        </div>
      ))}
    </div>
  );
}

function ChartSkeleton() {
  const bars = [42, 68, 54, 82, 36, 72, 58];
  return (
    <div className="holo-card relative overflow-hidden rounded-2xl border border-cyan-500/15 bg-slate-900/60 p-5">
      <div className="mb-4 space-y-2">
        <HoloSkeleton className="h-3.5 w-48" />
        <HoloSkeleton className="h-2.5 w-64" />
      </div>
      <div className="flex h-56 items-end gap-4 px-2">
        {bars.map((h, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-2">
            <HoloSkeleton className="w-full rounded-t-md" style={{ height: `${h}%` }} />
            <HoloSkeleton className="h-2 w-10" />
          </div>
        ))}
      </div>
    </div>
  );
}

export interface HoloLoadingProps {
  variant?: "cards" | "list" | "table" | "chart" | "dashboard" | "inline";
  count?: number;
  label?: string;
  sublabel?: string;
  className?: string;
}

/**
 * Animasi loading hologram + skeleton shimmer.
 * Dipakai saat data halaman sedang diambil agar layar tidak kosong lebih dulu.
 */
export function HoloLoading({
  variant = "cards",
  count = 4,
  label = "Memuat data",
  sublabel = "Menyinkronkan data dengan server posko",
  className = "",
}: HoloLoadingProps) {
  if (variant === "inline") {
    return (
      <div className={`flex items-center justify-center py-10 ${className}`}>
        <LoaderHeader label={label} sublabel={sublabel} />
      </div>
    );
  }

  return (
    <div className={`relative ${className}`} role="status" aria-live="polite">
      {/* Sapuan scan hologram vertikal */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-2xl">
        <div className="holo-scanline-move h-20 w-full bg-gradient-to-b from-transparent via-cyan-400/[0.07] to-transparent" />
      </div>

      <div className="mb-5">
        <LoaderHeader label={label} sublabel={sublabel} />
      </div>

      {variant === "dashboard" && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
          <ChartSkeleton />
          <div className="space-y-2.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <RowSkeleton key={i} />
            ))}
          </div>
        </div>
      )}

      {variant === "cards" && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: count }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {variant === "list" && (
        <div className="space-y-2.5">
          {Array.from({ length: count }).map((_, i) => (
            <RowSkeleton key={i} />
          ))}
        </div>
      )}

      {variant === "table" && <TableSkeleton rows={count} />}

      {variant === "chart" && (
        <div className="space-y-4">
          <ChartSkeleton />
        </div>
      )}
    </div>
  );
}
