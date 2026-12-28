// NFR-09 — konfigurasi produk SPL disertakan ke trace deployment agar dapat di-deploy sebagai beberapa produk live.
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  // File konfigurasi produk SPL dibaca lewat fs.readFileSync saat runtime,
  // sehingga harus disertakan ke dalam trace deployment (Vercel/serverless).
  outputFileTracingIncludes: {
    "/**/*": ["./config/products/*.json"],
  },
};

export default nextConfig;
