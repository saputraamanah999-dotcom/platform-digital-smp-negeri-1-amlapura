import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { get } from '../lib/api';

export type MenuItem = { id: number; label: string; url: string; parent_id: number | null; icon?: string | null; sort_order: number; target?: string; is_visible: boolean };
export type Banner = { id: number; title: string; body?: string | null; updated_at?: string | null; display_type?: string | null; priority?: string | null; cta_label?: string | null; cta_url?: string | null; category?: string | null; image_url?: string | null; alt_text?: string | null; color?: string | null; device_target?: string | null; page_target?: string | null; frequency?: string | null; target_audience?: string | null };

type SiteValue = {
  settings: Record<string, string>;
  menus: MenuItem[];
  banners: Banner[];
  loading: boolean;
  refresh: () => void;
};

const SiteContext = createContext<SiteValue>({ settings: {}, menus: [], banners: [], loading: true, refresh: () => {} });

export function SiteProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.all([
      get<{ data: Record<string, string> }>('/api/content?resource=site_settings').catch(() => ({ data: {} })),
      get<{ data: MenuItem[] }>('/api/content?resource=navigation_menus').catch(() => ({ data: [] })),
      get<{ data: Banner[] }>('/api/content?resource=banners').catch(() => ({ data: [] })),
    ]).then(([s, m, b]) => {
      if (!alive) return;
      setSettings(s.data || {});
      // Favicon follows the official logo once the school uploads it (settings.logo_url).
      const settingsMap = (s.data || {}) as Record<string, string>;
      const logo = (settingsMap.logo_url || '').trim();
      const icon = document.querySelector('link[rel="icon"]');
      if (icon && logo) icon.setAttribute('href', logo);
      setMenus(m.data || []);
      setBanners(b.data || []);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [tick]);

  const refresh = useCallback(() => setTick((t) => t + 1), []);
  const value = useMemo(() => ({ settings, menus, banners, loading, refresh }), [settings, menus, banners, loading, refresh]);
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
