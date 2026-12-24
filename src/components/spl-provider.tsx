"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { ProductConfig } from "@/lib/spl/types";
import type { SessionPayload } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n";

interface SplContextValue {
  config: ProductConfig | null;
  user: SessionPayload | null;
  loading: boolean;
  dict: ReturnType<typeof getDictionary>;
  refresh: () => Promise<void>;
}

const SplContext = createContext<SplContextValue>({
  config: null,
  user: null,
  loading: true,
  dict: getDictionary("id"),
  refresh: async () => {},
});

export function SplProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<ProductConfig | null>(null);
  const [user, setUser] = useState<SessionPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      const [cfgRes, meRes] = await Promise.all([
        fetch("/api/config"),
        fetch("/api/auth/me"),
      ]);
      if (cfgRes.ok) {
        setConfig(await cfgRes.json());
      }
      if (meRes.ok) {
        const data = await meRes.json();
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      // Gangguan jaringan/server: jangan biarkan promise rejection tak tertangani
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const dict = getDictionary(config?.features.language ?? "id");

  return (
    <SplContext.Provider value={{ config, user, loading, dict, refresh }}>
      {children}
    </SplContext.Provider>
  );
}

export function useSpl() {
  return useContext(SplContext);
}
