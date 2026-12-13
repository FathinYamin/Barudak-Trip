import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { PublicSitePayload } from '../types';
import { apiFetch } from '../utils/api';

interface SiteContextValue {
  site: PublicSitePayload | null;
  loading: boolean;
  error: string | null;
  refreshSite: () => Promise<void>;
}

const SiteContext = createContext<SiteContextValue | undefined>(undefined);

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [site, setSite] = useState<PublicSitePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshSite = useCallback(async () => {
    try {
      setError(null);
      const data = await apiFetch<PublicSitePayload>('/api/public/site');
      setSite(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data website.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSite();
  }, [refreshSite]);

  return (
    <SiteContext.Provider value={{ site, loading, error, refreshSite }}>
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
}
