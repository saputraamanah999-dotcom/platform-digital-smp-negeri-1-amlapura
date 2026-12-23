import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { get } from '../lib/api';
import { isSafeSocialUrl } from '../lib/social';

export type MenuItem = { id: number; label: string; url: string; parent_id: number | null; icon?: string | null; sort_order: number; target?: string; is_visible: boolean };
export type Banner = { id: number; title: string; body?: string | null; updated_at?: string | null; display_type?: string | null; priority?: string | null; cta_label?: string | null; cta_url?: string | null; category?: string | null; image_url?: string | null; alt_text?: string | null; color?: string | null; device_target?: string | null; page_target?: string | null; frequency?: string | null; target_audience?: string | null };

type SiteValue = {
  settings: Record<string, string>;
  menus: MenuItem[];
  banners: Banner[];
  loading: boolean;
  settingsError: string | null;
  refresh: () => void;
};

const SiteContext = createContext<SiteValue>({ settings: {}, menus: [], banners: [], loading: true, settingsError: null, refresh: () => {} });

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Warna utama dari menu Brand: diisi sekali, berubah di semua tempat. */
function applyBrandColor(color: string) {
  const prev = document.getElementById('brand-color-override');
  const valid = HEX.test(color);
  if (!valid) {
    prev?.remove();
    return;
  }
  const style = prev || document.createElement('style');
  style.id = 'brand-color-override';
  style.textContent = `:root{--color-gold:${color};--color-gold-light:${color}33;}`;
  document.head.appendChild(style);
}

export function SiteProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setSettingsError(null);
    Promise.all([
      get<{ data: Record<string, string> }>('/api/content?resource=site_settings'),
      get<{ data: MenuItem[] }>('/api/content?resource=navigation_menus').catch(() => ({ data: [] })),
      get<{ data: Banner[] }>('/api/content?resource=banners').catch(() => ({ data: [] })),
    ]).then(([s, m, b]) => {
      if (!alive) return;
      setSettings(s.data || {});
      // Favicon + ikon aplikasi mengikuti logo resmi yang diunggah di menu Brand.
      const settingsMap = (s.data || {}) as Record<string, string>;
      const logo = (settingsMap.logo_url || '').trim();
      if (logo && isSafeSocialUrl(logo)) {
        for (const sel of ['link[rel="icon"]', 'link[rel="apple-touch-icon"]']) {
          const el = document.querySelector(sel);
          if (el) el.setAttribute('href', logo);
        }
      }
      applyBrandColor((settingsMap.brand_primary_color || '').trim());
      setMenus(m.data || []);
      setBanners(b.data || []);
      setLoading(false);
    }).catch(() => {
      if (!alive) return;
      setSettingsError('Gagal memuat pengaturan situs. Periksa koneksi internet.');
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [tick]);

  const refresh = useCallback(() => setTick((t) => t + 1), []);
  const value = useMemo(() => ({ settings, menus, banners, loading, settingsError, refresh }), [settings, menus, banners, loading, settingsError, refresh]);
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
