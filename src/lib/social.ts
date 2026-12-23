/**
 * social.ts — Media sosial sekolah: satu sumber kebenaran untuk header,
 * menu HP, footer, dan halaman Kontak.
 *
 * Sumber data: site_settings (dikelola Admin → Brand → Media Sosial):
 *   instagram / facebook / youtube / tiktok / x_twitter : URL https
 *   social_order : urutan tampil, dipisah koma (mis. "instagram,youtube,tiktok")
 *   social_hidden: daftar kunci yang disembunyikan (mis. "x,tiktok")
 *
 * Aturan: hanya alamat https, akun kosong tidak ditampilkan,
 * jangan pernah mengarang akun resmi.
 */

export type SocialKey = 'instagram' | 'facebook' | 'youtube' | 'tiktok' | 'x_twitter';

export type SocialLink = { key: SocialKey; label: string; url: string; icon: string; aria: string };

const DEFINITIONS: Record<SocialKey, { label: string; icon: string }> = {
  instagram: { label: 'Instagram', icon: 'brand-instagram' },
  facebook: { label: 'Facebook', icon: 'brand-facebook' },
  youtube: { label: 'YouTube', icon: 'brand-youtube' },
  tiktok: { label: 'TikTok', icon: 'brand-tiktok' },
  x_twitter: { label: 'X (Twitter)', icon: 'brand-x' },
};

const ORDER_DEFAULT: SocialKey[] = ['instagram', 'facebook', 'youtube', 'tiktok', 'x_twitter'];

/** Hanya menerima alamat https yang valid; selain itu dianggap kosong. */
export function isSafeSocialUrl(raw: string): boolean {
  const v = (raw || '').trim();
  if (!v) return false;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && !!u.hostname && u.hostname.includes('.');
  } catch {
    return false;
  }
}

export function getSocialLinks(settings: Record<string, string>): SocialLink[] {
  const hidden = String(settings.social_hidden || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const order = String(settings.social_order || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((k): k is SocialKey => ORDER_DEFAULT.includes(k as SocialKey));
  for (const k of ORDER_DEFAULT) if (!order.includes(k)) order.push(k);

  const out: SocialLink[] = [];
  for (const key of order) {
    if (hidden.includes(key.replace('_twitter', '')) || hidden.includes(key)) continue;
    const raw = (settings[key] || '').trim();
    if (!isSafeSocialUrl(raw)) continue;
    const def = DEFINITIONS[key];
    out.push({
      key,
      label: def.label,
      icon: def.icon,
      url: raw,
      aria: `Buka ${def.label} resmi sekolah (tab baru)`,
    });
  }
  return out;
}

/** Tautan rute Google Maps dari lokasi pengunjung ke sekolah. */
export function directionsUrl(lat: number | string, lng: number | string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(lat)},${encodeURIComponent(lng)}`;
}

/** Koordinat sekolah dari pengaturan admin dengan nilai awal yang aman. */
export function schoolCoords(settings: Record<string, string>): { lat: number; lng: number } {
  const lat = Number(settings.map_lat);
  const lng = Number(settings.map_lng);
  const okLat = Number.isFinite(lat) && lat >= -90 && lat <= 90;
  const okLng = Number.isFinite(lng) && lng >= -180 && lng <= 180;
  return okLat && okLng ? { lat, lng } : { lat: -8.4336, lng: 115.6114 };
}
