"use client";

import React, { useId } from "react";

interface PoskoLogLogoProps {
  className?: string;
}

/**
 * Logo resmi PoskoLog (Shelter Arch + Isometric Supply Cube + Negative-Space Heart).
 */
export function PoskoLogLogo({ className = "h-7 w-7" }: PoskoLogLogoProps) {
  const uid = useId().replace(/:/g, "");
  const archId = `${uid}-arch`;
  const topId = `${uid}-top`;
  const leftId = `${uid}-left`;
  const rightId = `${uid}-right`;
  const amberId = `${uid}-amber`;
  const maskId = `${uid}-mask`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      fill="none"
      className={className}
      role="img"
      aria-label="Logo PoskoLog"
    >
      <defs>
        <linearGradient id={archId} x1="16" y1="28" x2="104" y2="78" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="50%" stopColor="#14b8a6" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
        <linearGradient id={topId} x1="37" y1="39" x2="83" y2="65" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
        <linearGradient id={leftId} x1="37" y1="55" x2="58" y2="93" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
        <linearGradient id={rightId} x1="62" y1="93" x2="83" y2="55" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0891b2" />
          <stop offset="60%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <radialGradient id={amberId} cx="80" cy="58" r="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
        <mask id={maskId}>
          <rect x="0" y="0" width="120" height="120" fill="white" />
          <path
            d="M 60 74.2 C 57.6 70.0 50.6 70.4 50.6 76.2 C 50.6 81.2 56.2 85.0 60 88.8 C 63.8 85.0 69.4 81.2 69.4 76.2 C 69.4 70.4 62.4 70.0 60 74.2 Z"
            fill="black"
          />
        </mask>
      </defs>

      <g transform="translate(0 6)">
        <path
          d="M 60 10 L 104 35.4 L 104 85.7 L 89 77 L 89 44.1 L 60 27.3 L 31 44.1 L 31 77 L 16 85.7 L 16 35.4 Z"
          fill={`url(#${archId})`}
        />
        <path d="M 60 39 L 82.5 52 L 60 65 L 37.5 52 Z" fill={`url(#${topId})`} />
        <g mask={`url(#${maskId})`}>
          <path d="M 37.5 55.4 L 58.4 67.5 L 58.4 93.5 L 37.5 81.4 Z" fill={`url(#${leftId})`} />
          <path d="M 61.6 67.5 L 82.5 55.4 L 82.5 81.4 L 61.6 93.5 Z" fill={`url(#${rightId})`} />
          <path d="M 61.6 67.5 L 82.5 55.4 L 82.5 81.4 L 61.6 93.5 Z" fill={`url(#${amberId})`} />
        </g>
      </g>
    </svg>
  );
}

/**
 * Wordmark dua nada resmi PoskoLog ("Posko" putih + "Log" cyan).
 */
export function PoskoLogWordmark({ className = "text-base" }: { className?: string }) {
  return (
    <span className={`font-extrabold tracking-tight text-white ${className}`}>
      Posko<span className="text-cyan-400">Log</span>
    </span>
  );
}
