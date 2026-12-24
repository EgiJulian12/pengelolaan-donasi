import React from "react";
import { SplProvider } from "@/components/spl-provider";
import { AppShell } from "@/components/layout/app-shell";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SplProvider>
      <AppShell>{children}</AppShell>
    </SplProvider>
  );
}
