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

const LOAD_MS = 60000; // polling cadangan pengaturan situs (Prompt Induk §5)

export function SiteProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const load = useCallback(async () => {
    try {
      const [s, m, b] = await Promise.all([
        get<{ data: Record<string, string> }>('/api/content?resource=site_settings'),
        get<{ data: MenuItem[] }>('/api/content?resource=navigation_menus').catch(() => ({ data: [] as MenuItem[] })),
        get<{ data: Banner[] }>('/api/content?resource=banners').catch(() => ({ data: [] as Banner[] })),
      ]);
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
      setSettingsError(null);
    } catch {
      setSettingsError('Gagal memuat pengaturan situs. Periksa koneksi internet.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Muat awal + polling cadangan setiap 60 detik.
  useEffect(() => {
    let alive = true;
    setLoading(true);
    load().then(() => { if (alive) setLoading(false); });
    const timer = window.setInterval(() => { if (alive && document.visibilityState === 'visible') load(); }, LOAD_MS);
    return () => { alive = false; window.clearInterval(timer); };
  }, [load]);

  // Realtime: server mengirim sinyal "resource X berubah" lewat broadcast
  // (Prompt Induk §5). Klien memuat ulang lewat API, bukan akses langsung.
  useEffect(() => {
    let unsub: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      try {
        const mod = await import('../lib/supabase');
        const supabase = (mod as { default: import('@supabase/supabase-js').SupabaseClient }).default;
        if (cancelled || !supabase) return;
        const channel = supabase.channel('site-updates', { config: { broadcast: { self: false } } });
        channel.on('broadcast', { event: 'resource' }, ({ payload }: { payload: { resource?: string } }) => {
          const r = payload?.resource || '';
          if (['site_settings', 'navigation_menus', 'banners', 'announcements', 'hero_slides'].includes(r)) load();
        });
        channel.subscribe((status) => { if (status === 'CHANNEL_ERROR') unsub?.(); });
        unsub = () => { void supabase.removeChannel(channel); };
      } catch { /* realtime bersifat bonus; polling tetap berjalan */ }
    })();
    return () => { cancelled = true; unsub?.(); };
  }, [load]);

  const refresh = useCallback(() => { void load(); }, [load]);
  const value = useMemo(() => ({ settings, menus, banners, loading, settingsError, refresh }), [settings, menus, banners, loading, settingsError, refresh]);
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
