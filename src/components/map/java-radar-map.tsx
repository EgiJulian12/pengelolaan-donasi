"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Crosshair, Minus, Plus } from "lucide-react";

export interface MapDisasterNode {
  id: string;
  namaKejadian: string;
  jenisBencana: string;
  tingkatKeparahan: string;
  koordinat: string;
  mapX: number; // 0..1000 SVG coordinate (fallback)
  mapY: number; // 0..420 SVG coordinate (fallback)
  regionLabel: string;
}

interface JavaRadarMapProps {
  nodes: MapDisasterNode[];
  selectedId: string;
  onSelect: (id: string) => void;
  is3D: boolean;
}

const TILE = 256;
const MIN_ZOOM = 5;
const MAX_ZOOM = 18;

// Sumber tile peta asli (Web Mercator), dicoba berurutan:
// 1) Esri World Street Map — cepat, tidak rate-limit ketat untuk pemakaian interaktif
// 2) Esri World Topo Map — cadangan visual berbeda dari server yang sama
// 3) OpenStreetMap DE — cadangan terakhir
const TILE_PROVIDERS: { name: string; attribution: string; url: (z: number, x: number, y: number) => string }[] = [
  {
    name: "Esri World Street Map",
    attribution: "© Esri, HERE, Garmin, © OpenStreetMap contributors",
    url: (z, x, y) =>
      `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${y}/${x}`,
  },
  {
    name: "Esri World Topo Map",
    attribution: "© Esri, HERE, Garmin, © OpenStreetMap contributors",
    url: (z, x, y) =>
      `https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/${z}/${y}/${x}`,
  },
  {
    name: "OpenStreetMap DE",
    attribution: "© OpenStreetMap contributors",
    url: (z, x, y) => `https://tile.openstreetmap.de/${z}/${x}/${y}.png`,
  },
];

// Filter CSS untuk mengubah tile peta asli menjadi tampilan hologram
// (biru neon di atas gelap, sungai & jalan tetap terbaca jelas).
const HOLO_TILE_FILTER =
  "invert(1) hue-rotate(180deg) saturate(1.75) brightness(0.9) contrast(1.14)";

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

// Transformasi plane peta saat mode 3D: rotateX(36deg) rotateZ(-7deg) scale(1.16)
const TILT_X = (36 * Math.PI) / 180;
const TILT_Z = (7 * Math.PI) / 180;
const TILT_SCALE = 1.16;
const PERSPECTIVE = 1400;

/**
 * Kebalikan transformasi 3D untuk posisi layar (dx, dy) relatif terhadap pusat
 * container → koordinat pada bidang peta (sebelum diputar/dimiringkan).
 * Dipakai agar drag, zoom, dan readout koordinat tetap akurat saat mode 3D.
 */
function untransform(dx: number, dy: number, is3D: boolean) {
  if (!is3D) return { x: dx, y: dy };
  // Maju (CSS: scale(k) → rotateZ(-7°) → rotateX(36°) → perspektif d):
  //   a = x·cosφ + y·sinφ, b = −x·sinφ + y·cosφ
  //   X = k·a / (1 − k·b·sinθ/d), Y = k·b·cosθ / (1 − k·b·sinθ/d)
  // Invers eksak (φ = 7°, θ = 36°):
  const cosX = Math.cos(TILT_X);
  const sinX = Math.sin(TILT_X);
  const cosZ = Math.cos(TILT_Z);
  const sinZ = Math.sin(TILT_Z);
  const denom = TILT_SCALE * (cosX + (dy * sinX) / PERSPECTIVE);
  return {
    x: (dx * cosX * cosZ - dy * sinZ) / denom,
    y: (dx * cosX * sinZ + dy * cosZ) / denom,
  };
}

/** Normalisasi koordinat Web Mercator (0..1) */
function project(lat: number, lng: number) {
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: (lng + 180) / 360,
    y: 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI),
  };
}

function unproject(x: number, y: number) {
  const lng = x * 360 - 180;
  const lat = (180 / Math.PI) * Math.atan(Math.sinh(Math.PI * (1 - 2 * y)));
  return { lat, lng };
}

/** Parse koordinat format "07°39'S 107°41'E" menjadi lat/lng desimal */
export function parseKoordinat(input: string): { lat: number; lng: number } | null {
  const m = input.match(
    /(\d+)\s*[°º]\s*(\d+)?\s*['′]?\s*([NS])\s*[, ]\s*(\d+)\s*[°º]\s*(\d+)?\s*['′]?\s*([EW])/i
  );
  if (!m) return null;
  let lat = Number(m[1]) + Number(m[2] ?? 0) / 60;
  let lng = Number(m[4]) + Number(m[5] ?? 0) / 60;
  if (m[3].toUpperCase() === "S") lat = -lat;
  if (m[6].toUpperCase() === "W") lng = -lng;
  return { lat, lng };
}

function formatGeo(lat: number, lng: number) {
  const latTxt = `${Math.abs(lat).toFixed(3)}°${lat < 0 ? "S" : "N"}`;
  const lngTxt = `${Math.abs(lng).toFixed(3)}°${lng < 0 ? "W" : "E"}`;
  return `${latTxt} ${lngTxt}`;
}

export function JavaRadarMap({ nodes, selectedId, onSelect, is3D }: JavaRadarMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cursorRef = useRef<HTMLSpanElement | null>(null);

  const [size, setSize] = useState({ w: 0, h: 0 });
  const sizeRef = useRef(size);
  sizeRef.current = size;

  // Titik bencana dalam koordinat nyata + proyeksi Mercator
  const points = useMemo(
    () =>
      nodes.map((node) => {
        const parsed = parseKoordinat(node.koordinat);
        // Fallback bila string koordinat gagal diparse: petakan mapX/mapY ke bounding box Jawa Barat
        const lat = parsed?.lat ?? -5.9 - (node.mapY / 100) * 1.9;
        const lng = parsed?.lng ?? 106.0 + (node.mapX / 100) * 2.9;
        const p = project(lat, lng);
        return { node, lat, lng, x: p.x, y: p.y };
      }),
    [nodes]
  );

  // View = pusat peta (koordinat Mercator 0..1) + zoom kontinu
  const [view, setView] = useState({ x: 0.799, y: 0.52, zoom: 8 });
  const viewRef = useRef(view);
  viewRef.current = view;

  const [dragging, setDragging] = useState(false);
  const animRef = useRef<number | null>(null);
  const dragRef = useRef<{
    px: number;
    py: number;
    ux: number; // offset bidang peta pada titik awal drag (sudah dikompensasi 3D)
    uy: number;
    vx: number;
    vy: number;
    moved: boolean;
    pointerId: number;
  } | null>(null);

  /* ------------------------------ Ukuran container ------------------------------ */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      setSize({ w: r.width, h: r.height });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* ------------------------------- Animasi kamera ------------------------------- */
  const animateTo = useCallback((target: { x: number; y: number; zoom: number }, duration = 800) => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const from = { ...viewRef.current };
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      setView({
        x: from.x + (target.x - from.x) * e,
        y: from.y + (target.y - from.y) * e,
        zoom: from.zoom + (target.zoom - from.zoom) * e,
      });
      if (t < 1) {
        animRef.current = requestAnimationFrame(tick);
      } else {
        animRef.current = null;
      }
    };
    animRef.current = requestAnimationFrame(tick);
  }, []);

  /* --------------------------- Fit semua titik bencana -------------------------- */
  const fitToPoints = useCallback(
    (animate = true) => {
      const { w, h } = sizeRef.current;
      if (!w || !h || !points.length) return;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of points) {
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y);
      }
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      const pad = 0.22;
      const spanX = Math.max(maxX - minX, 0.0006);
      const spanY = Math.max(maxY - minY, 0.0006);
      const zoomX = Math.log2((w * (1 - pad * 2)) / (spanX * TILE));
      const zoomY = Math.log2((h * (1 - pad * 2)) / (spanY * TILE));
      const zoom = clamp(Math.min(zoomX, zoomY), MIN_ZOOM, MAX_ZOOM);
      const target = { x: cx, y: cy, zoom };
      if (animate) {
        animateTo(target, 900);
      } else {
        if (animRef.current) {
          cancelAnimationFrame(animRef.current);
          animRef.current = null;
        }
        setView(target);
      }
    },
    [points, animateTo]
  );

  // Auto-fit saat pertama kali ukuran tersedia / data berubah
  useEffect(() => {
    if (!size.w || !size.h || !points.length) return;
    fitToPoints(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, size.w > 0, size.h > 0]);

  // Terbang ke titik yang dipilih (hanya saat seleksi berubah)
  const prevSelectedRef = useRef(selectedId);
  useEffect(() => {
    if (prevSelectedRef.current === selectedId) return;
    prevSelectedRef.current = selectedId;
    const p = points.find((pt) => pt.node.id === selectedId);
    if (!p || !sizeRef.current.w) return;
    animateTo({ x: p.x, y: p.y, zoom: Math.max(viewRef.current.zoom, 10.4) }, 850);
  }, [selectedId, points, animateTo]);

  // Bersihkan animasi saat unmount
  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  /* ---------------------------------- Zoom -------------------------------------- */
  const zoomAt = useCallback(
    (targetZoom: number, sx: number, sy: number) => {
      const v = viewRef.current;
      const { w, h } = sizeRef.current;
      const z = clamp(targetZoom, MIN_ZOOM, MAX_ZOOM);
      const s0 = TILE * Math.pow(2, v.zoom);
      const s1 = TILE * Math.pow(2, z);
      // Kompensasi kemiringan 3D agar titik di bawah kursor tetap stabil
      const p = untransform(sx - w / 2, sy - h / 2, is3D);
      const gx = v.x + p.x / s0;
      const gy = v.y + p.y / s0;
      setView({
        x: gx - p.x / s1,
        y: gy - p.y / s1,
        zoom: z,
      });
    },
    [is3D]
  );

  // Saat zoom dimulai, siapkan animasi halus antar level tile.
  const zoomByCenter = useCallback(
    (delta: number) => {
      const v = viewRef.current;
      animateTo({ x: v.x, y: v.y, zoom: clamp(v.zoom + delta, MIN_ZOOM, MAX_ZOOM) }, 300);
    },
    [animateTo]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
        animRef.current = null;
      }
      const rect = el.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const delta = clamp(-e.deltaY * 0.0025, -1.2, 1.2);
      zoomAt(viewRef.current.zoom + delta, sx, sy);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);
  /* -------------------------------- Drag / Pan ---------------------------------- */
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    // Simpan posisi awal kursor dalam koordinat bidang peta (bebas perspektif 3D)
    const p0 = untransform(
      e.clientX - rect.left - rect.width / 2,
      e.clientY - rect.top - rect.height / 2,
      is3D
    );
    dragRef.current = {
      px: e.clientX,
      py: e.clientY,
      ux: p0.x,
      uy: p0.y,
      vx: viewRef.current.x,
      vy: viewRef.current.y,
      moved: false,
      pointerId: e.pointerId,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      if (sx >= 0 && sy >= 0 && sx <= rect.width && sy <= rect.height && cursorRef.current) {
        const v = viewRef.current;
        const s = TILE * Math.pow(2, v.zoom);
        const p = untransform(sx - rect.width / 2, sy - rect.height / 2, is3D);
        const geo = unproject(v.x + p.x / s, v.y + p.y / s);
        cursorRef.current.textContent = formatGeo(geo.lat, geo.lng);
      }
    }

    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.px;
    const dy = e.clientY - d.py;
    if (!d.moved && Math.hypot(dx, dy) > 4) d.moved = true;
    if (!d.moved) return;
    if (!dragging) setDragging(true);
    const s = TILE * Math.pow(2, viewRef.current.zoom);
    // Hitung offset bidang dari posisi kursor saat ini (bukan selisih piksel layar)
    // agar drag tetap 1:1 dengan peta di bawah kursor meski perspektif 3D non-linear.
    const rect = e.currentTarget.getBoundingClientRect();
    const p = untransform(
      e.clientX - rect.left - rect.width / 2,
      e.clientY - rect.top - rect.height / 2,
      is3D
    );
    setView((v) => ({ ...v, x: d.vx - (p.x - d.ux) / s, y: d.vy - (p.y - d.uy) / s }));
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
      setDragging(false);
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    zoomAt(viewRef.current.zoom + 1, e.clientX - rect.left, e.clientY - rect.top);
  };

  const [providerIdx, setProviderIdx] = useState(0);
  const provider = TILE_PROVIDERS[Math.min(providerIdx, TILE_PROVIDERS.length - 1)];

  // Tile yang gagal dimuat dilacak lewat state (bukan mutasi DOM) agar aman saat hidrasi.
  // Disimpan bersama jumlah percobaan ulang: tile yang gagal sementara karena jaringan
  // lambat akan dicoba ulang otomatis (tidak hilang permanen saat zoom).
  const [failedTiles, setFailedTiles] = useState<Map<string, number>>(() => new Map());
  const retryTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const retryCountRef = useRef<Map<string, number>>(new Map());

  // Jendela waktu kegagalan: provider dianggap bermasalah HANYA jika banyak tile gagal
  // dalam waktu singkat (mis. server down/diblokir). Satu-dua tile lambat atau sesekali
  // gagal tidak boleh memicu pergantian provider, karena itu yang membuat peta
  // sempat kosong/hilang saat zoom.
  const failWindowRef = useRef<number[]>([]);
  useEffect(() => {
    setFailedTiles(new Map());
    failWindowRef.current = [];
    retryCountRef.current.clear();
    const timers = retryTimersRef.current;
    timers.forEach((t) => clearTimeout(t));
    timers.clear();
  }, [providerIdx]);

  // Bersihkan timer retry saat unmount
  useEffect(() => {
    const timers = retryTimersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  /* --------------------------------- Tile grid ---------------------------------- */
  // Petakan tile yang sedang terlihat pada level zoom `tz` (integer) untuk viewport w x h.
  const tilesForZoom = useCallback(
    (tzRaw: number, v: { x: number; y: number; zoom: number }, w: number, h: number, pad = 0) => {
      const tz = clamp(tzRaw, MIN_ZOOM, MAX_ZOOM);
      const sc = Math.pow(2, v.zoom - tz);
      const n = Math.pow(2, tz);
      const cxPx = v.x * TILE * n;
      const cyPx = v.y * TILE * n;
      const left = cxPx - (w + pad * TILE) / (2 * sc);
      const top = cyPx - (h + pad * TILE) / (2 * sc);
      const minTx = Math.floor(left / TILE);
      const maxTx = Math.floor((left + (w + pad * TILE) / sc) / TILE);
      const minTy = Math.max(0, Math.floor(top / TILE));
      const maxTy = Math.min(n - 1, Math.floor((top + (h + pad * TILE) / sc) / TILE));
      const list: {
        key: string;
        url: string;
        left: number;
        top: number;
        size: number;
      }[] = [];
      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          const wx = ((tx % n) + n) % n;
          list.push({
            key: `${providerIdx}-${tz}-${wx}-${ty}`,
            url: provider.url(tz, wx, ty),
            left: (tx * TILE - left) * sc,
            top: (ty * TILE - top) * sc,
            size: TILE * sc + 0.6,
          });
        }
      }
      return list;
    },
    [provider, providerIdx]
  );

  const tzRound = clamp(Math.round(view.zoom), MIN_ZOOM, MAX_ZOOM);
  const tzFloor = clamp(Math.floor(view.zoom), MIN_ZOOM, MAX_ZOOM);

  const { tiles, baseTiles } = useMemo(() => {
    if (!size.w || !size.h) return { tiles: [], baseTiles: [] };
    const main = tilesForZoom(tzRound, view, size.w, size.h);
    // Saat zoom berada di paruh atas antara dua level (mis. 8.6), tampilkan level di
    // bawahnya sebagai lapisan fondasi agar peta tidak pernah kosong selama tile
    // level baru masih dimuat.
    const base =
      tzFloor !== tzRound ? tilesForZoom(tzFloor, view, size.w, size.h) : [];
    return { tiles: main, baseTiles: base };
  }, [view, size, tilesForZoom, tzRound, tzFloor]);

  // Preload level tile saat ini + satu level di atas & bawahnya di sekitar viewport.
  // Tujuannya agar ketika zoom melewati ambang level (x.5), tile level baru sudah ada di
  // cache browser dan tampil seketika tanpa layar kosong.
  const preloadedRef = useRef<Set<string>>(new Set());
  // Hanya dipicu saat level zoom / provider berubah (bukan tiap frame pan) agar tidak
  // membanjiri jaringan dengan ratusan permintaan gambar.
  const viewForPreloadRef = useRef(view);
  viewForPreloadRef.current = view;
  useEffect(() => {
    if (!size.w || !size.h) return;
    const v = viewForPreloadRef.current;
    const urls = new Set<string>();
    for (const dz of [-1, 0, 1]) {
      const z = clamp(v.zoom + dz, MIN_ZOOM, MAX_ZOOM);
      const tz = Math.round(z);
      const list = tilesForZoom(tz, { x: v.x, y: v.y, zoom: tz }, size.w, size.h, 1);
      for (const t of list) urls.add(t.url);
    }
    for (const url of urls) {
      if (preloadedRef.current.has(url)) continue;
      preloadedRef.current.add(url);
      const img = new Image();
      img.decoding = "async";
      img.src = url;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tzRound, providerIdx, size.w, size.h, tilesForZoom]);

  // Tile yang gagal dicoba ulang SEKALI (dengan remount <img>), lalu jika tetap gagal
  // disembunyikan (attempts >= 2). Kegagalan sementara tidak membuat tile hilang permanen.
  const handleTileError = (key: string, url: string) => {
    setFailedTiles((prev) => {
      const next = new Map(prev);
      next.set(key, (prev.get(key) ?? 0) + 1);
      return next;
    });
    const now = Date.now();
    const win = failWindowRef.current.filter((t) => now - t < 4000);
    win.push(now);
    failWindowRef.current = win;
    // Butuh >= 6 tile gagal dalam 4 detik untuk pindah ke provider cadangan
    if (win.length >= 6 && providerIdx < TILE_PROVIDERS.length - 1) {
      failWindowRef.current = [];
      preloadedRef.current = new Set();
      setProviderIdx((i) => i + 1);
      return;
    }
    // Jadwalkan retry SATU KALI per tile (hanya jika belum pernah dicoba ulang)
    if ((retryCountRef.current.get(key) ?? 0) < 1 && !retryTimersRef.current.has(key)) {
      retryCountRef.current.set(key, 1);
      const timer = setTimeout(() => {
        retryTimersRef.current.delete(key);
        preloadedRef.current.delete(url);
        setFailedTiles((prev) => {
          // Jangan remount jika tile sudah gagal 2x (sudah permanen untuk level ini)
          if ((prev.get(key) ?? 0) !== 1) return prev;
          const next = new Map(prev);
          next.delete(key);
          return next;
        });
      }, 1500);
      retryTimersRef.current.set(key, timer);
    }
  };

  // Posisi layar tiap titik bencana
  const screenPoints = useMemo(() => {
    const s = TILE * Math.pow(2, view.zoom);
    return points.map((p) => ({
      ...p,
      sx: (p.x - view.x) * s + size.w / 2,
      sy: (p.y - view.y) * s + size.h / 2,
    }));
  }, [points, view, size]);

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDoubleClick={handleDoubleClick}
      className={`relative h-[440px] w-full touch-none select-none overflow-hidden rounded-2xl border border-cyan-500/30 bg-[#020814] shadow-[0_0_60px_rgba(56,189,248,0.12)_inset] sm:h-[510px] ${
        dragging ? "cursor-grabbing" : "cursor-grab"
      }`}
      style={{ perspective: `${PERSPECTIVE}px` }}
    >
      {/* Plane peta (miring saat mode 3D) */}
      <div
        className="absolute inset-0 transition-transform duration-700 ease-out"
        style={{
          transformStyle: "preserve-3d",
          transform: is3D
            ? "rotateX(36deg) rotateZ(-7deg) scale(1.16)"
            : "rotateX(0deg) rotateZ(0deg) scale(1)",
        }}
      >
        {/* Layer tile peta asli + filter hologram */}
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{ filter: HOLO_TILE_FILTER, opacity: 0.92 }}
        >
          {/* Lapisan fondasi (level lebih rendah) — hanya saat zoom di paruh atas */}
          {baseTiles.map((t) => {
            const attempts = failedTiles.get(t.key) ?? 0;
            if (attempts >= 2) return null;
            return (
              <img
                key={`base-${t.key}-${attempts}`}
                src={t.url}
                alt=""
                draggable={false}
                decoding="async"
                loading="eager"
                onError={() => handleTileError(t.key, t.url)}
                style={{
                  position: "absolute",
                  left: `${t.left}px`,
                  top: `${t.top}px`,
                  width: `${t.size}px`,
                  height: `${t.size}px`,
                  maxWidth: "none",
                  zIndex: 0,
                }}
              />
            );
          })}
          {tiles.map((t) => {
            const attempts = failedTiles.get(t.key) ?? 0;
            if (attempts >= 2) return null;
            return (
              <img
                // attempts ikut di key agar retry memaksa elemen <img> baru (request ulang)
                key={`${t.key}-${attempts}`}
                src={t.url}
                alt=""
                draggable={false}
                decoding="async"
                loading="eager"
                onError={() => handleTileError(t.key, t.url)}
                style={{
                  position: "absolute",
                  left: `${t.left}px`,
                  top: `${t.top}px`,
                  width: `${t.size}px`,
                  height: `${t.size}px`,
                  maxWidth: "none",
                  zIndex: 1,
                }}
              />
            );
          })}
        </div>

        {/* Lapisan hologram: warna neon, grid, scanline, vignette */}
        <div className="pointer-events-none absolute inset-0">
          {/* Wash cyan */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(56,189,248,0.16),_rgba(2,8,20,0.35)_70%,_rgba(2,8,20,0.75)_100%)] mix-blend-screen" />
          {/* Grid taktis */}
          <div
            className="absolute inset-0 opacity-70"
            style={{
              backgroundImage:
                "linear-gradient(rgba(56,189,248,0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.10) 1px, transparent 1px)",
              backgroundSize: "44px 44px",
            }}
          />
          {/* Scanline halus */}
          <div
            className="absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, rgba(56,189,248,0.07) 0px, rgba(56,189,248,0.07) 1px, transparent 1px, transparent 4px)",
            }}
          />
          {/* Berkas scan bergerak */}
          <div
            className="absolute left-0 right-0 h-28 bg-[linear-gradient(180deg,transparent,rgba(56,189,248,0.18)_55%,rgba(186,230,253,0.55)_50%,transparent)] mix-blend-screen"
            style={{ animation: "holo-scan 5.5s linear infinite", top: 0 }}
          />
          {/* Vignette tepi */}
          <div className="absolute inset-0 shadow-[inset_0_0_90px_26px_rgba(2,8,20,0.9)]" />
        </div>

        {/* Radar sweep melingkar di sekitar titik terpilih */}
        {screenPoints
          .filter((p) => p.node.id === selectedId)
          .map((p) => (
            <div
              key={`sweep-${p.node.id}`}
              className="pointer-events-none absolute"
              style={{ left: p.sx, top: p.sy, transform: "translate(-50%, -50%)" }}
            >
              <div
                className="h-[190px] w-[190px] rounded-full opacity-45"
                style={{
                  background:
                    "conic-gradient(from 0deg, rgba(56,189,248,0.55) 0deg, transparent 70deg, transparent 360deg)",
                  animation: "holo-sweep 4s linear infinite",
                }}
              />
              <div className="absolute inset-0 rounded-full border border-cyan-400/25" />
            </div>
          ))}

        {/* Beacon tiap bencana (tetap tegak saat plane miring) */}
        {screenPoints.map((p) => {
          const node = p.node;
          const isSelected = node.id === selectedId;
          const severity = (node.tingkatKeparahan || "").toUpperCase();
          const isCritical = severity === "KRITIS";
          const isHigh = severity === "TINGGI";

          const beamColor = isCritical
            ? "from-rose-500/95 via-rose-500/40 to-transparent"
            : isHigh
            ? "from-amber-400/95 via-amber-400/40 to-transparent"
            : "from-cyan-400/95 via-cyan-400/40 to-transparent";

          const dotColor = isCritical
            ? "bg-rose-500 border-rose-200 shadow-[0_0_18px_#f43f5e]"
            : isHigh
            ? "bg-amber-400 border-amber-100 shadow-[0_0_18px_#f59e0b]"
            : "bg-cyan-400 border-cyan-100 shadow-[0_0_18px_#38bdf8]";

          const ringColor = isCritical
            ? "border-rose-400/70"
            : isHigh
            ? "border-amber-300/70"
            : "border-cyan-300/70";

          return (
            <button
              key={node.id}
              type="button"
              onClick={() => onSelect(node.id)}
              style={{
                left: `${p.sx}px`,
                top: `${p.sy}px`,
                transform: "translate(-50%, -100%)",
              }}
              className="group absolute z-20 flex flex-col items-center focus:outline-none"
            >
              <div
                className="flex flex-col items-center"
                style={{
                  transformStyle: "preserve-3d",
                  transformOrigin: "50% 100%",
                  // Invers dari transform plane (rotateX(36) rotateZ(-7) scale(1.16)):
                  // CSS menerapkan fungsi paling kanan lebih dulu, jadi urutannya dibalik.
                  transform: is3D ? "scale(0.862) rotateZ(7deg) rotateX(-36deg)" : "none",
                }}
              >
                {/* Label wilayah */}
                <div
                  className={`mb-1 whitespace-nowrap rounded-lg border px-2.5 py-0.5 font-mono text-[10px] font-bold backdrop-blur-md transition ${
                    isSelected
                      ? "border-amber-400 bg-slate-950/95 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.4)]"
                      : "border-cyan-500/40 bg-slate-950/85 text-cyan-100 group-hover:border-cyan-300 group-hover:text-white"
                  }`}
                >
                  {node.regionLabel}
                </div>

                {/* Tiang sinyal hologram */}
                <div
                  className={`w-[3px] rounded-full bg-gradient-to-t transition-all ${beamColor} ${
                    isSelected ? "h-16" : "h-9 group-hover:h-12"
                  }`}
                  style={{ animation: "holo-beam 2.2s ease-in-out infinite" }}
                />

                {/* Basis beacon */}
                <div className="relative flex items-center justify-center">
                  <span
                    className={`absolute h-9 w-9 rounded-full border ${ringColor} ${
                      isSelected ? "animate-ping" : "opacity-60 group-hover:animate-ping"
                    }`}
                  />
                  <span
                    className={`relative h-3.5 w-3.5 rounded-full border-2 transition-transform ${
                      isSelected ? "scale-125" : "group-hover:scale-110"
                    } ${dotColor}`}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* ---------- Overlay HUD (tidak ikut miring) ---------- */}
      {/* Corner brackets */}
      <div className="pointer-events-none absolute left-3 top-3 h-5 w-5 border-l-2 border-t-2 border-cyan-400/70" />
      <div className="pointer-events-none absolute right-3 top-3 h-5 w-5 border-r-2 border-t-2 border-cyan-400/70" />
      <div className="pointer-events-none absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 border-cyan-400/70" />
      <div className="pointer-events-none absolute bottom-3 right-3 h-5 w-5 border-b-2 border-r-2 border-cyan-400/70" />

      {/* Readout koordinat & zoom */}
      <div className="pointer-events-none absolute right-4 top-4 z-30 flex flex-col items-end gap-1 font-mono text-[10px]">
        <span className="rounded-md border border-cyan-500/30 bg-slate-950/75 px-2 py-1 text-cyan-300 backdrop-blur-md">
          ZOOM {view.zoom.toFixed(1)} · {Math.round(Math.pow(2, view.zoom) * TILE)}px/360°
        </span>
        <span className="flex items-center gap-1.5 rounded-md border border-cyan-500/20 bg-slate-950/65 px-2 py-1 text-slate-300 backdrop-blur-md">
          <Crosshair className="h-3 w-3 text-cyan-400" />
          <span ref={cursorRef}>7.200°S 107.600°E</span>
        </span>
        <span className="flex items-center gap-1.5 text-[9px] uppercase tracking-widest text-cyan-400/80">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
          Peta Langsung · {provider.name}
        </span>
      </div>

      {/* Kontrol zoom */}
      <div className="absolute right-4 top-1/2 z-30 flex -translate-y-1/2 flex-col gap-1.5">
        <button
          type="button"
          aria-label="Perbesar peta"
          onClick={() => zoomByCenter(1)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/35 bg-slate-950/80 text-cyan-300 backdrop-blur-md transition hover:border-cyan-300 hover:text-white"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Perkecil peta"
          onClick={() => zoomByCenter(-1)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/35 bg-slate-950/80 text-cyan-300 backdrop-blur-md transition hover:border-cyan-300 hover:text-white"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Lihat semua titik bencana"
          onClick={() => fitToPoints(true)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/35 bg-slate-950/80 text-cyan-300 backdrop-blur-md transition hover:border-amber-300 hover:text-amber-300"
        >
          <Crosshair className="h-4 w-4" />
        </button>
      </div>

      {/* Pemilih wilayah cepat */}
      <div className="absolute bottom-3 left-3 right-3 z-30 flex flex-wrap gap-1.5 pr-28">
        {nodes.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => onSelect(n.id)}
            className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] font-semibold backdrop-blur-md transition ${
              n.id === selectedId
                ? "border-amber-400 bg-amber-500/20 text-amber-300"
                : "border-slate-700/80 bg-slate-900/85 text-slate-400 hover:border-cyan-400/60 hover:text-white"
            }`}
          >
            {n.regionLabel}
          </button>
        ))}
      </div>

      {/* Atribusi */}
      <div className="pointer-events-none absolute bottom-4 right-4 z-20 font-mono text-[9px] text-cyan-300/50">
        {provider.attribution}
      </div>
    </div>
  );
}
