import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PoskoLog — Sistem Pengelolaan Donasi & Logistik Bencana",
  description:
    "Software Product Line pengelolaan donasi, stok logistik, pengadaan, dan distribusi bantuan posko pengungsian bencana.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body
        className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
