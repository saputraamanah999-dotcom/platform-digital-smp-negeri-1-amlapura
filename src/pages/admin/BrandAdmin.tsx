import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import Icon from '../../components/Icon';
import { Button, Card, EmptyState, ErrorState, Field, Input, Notice, Skeleton, Toggle, cn, useToast } from '../../components/ui';
import { useFetch } from '../../lib/hooks';
import { useSite } from '../../contexts/SiteContext';
import { useAuth } from '../../contexts/AuthContext';
import { post, put, uploadFile } from '../../lib/api';
import { directionsUrl, isSafeSocialUrl } from '../../lib/social';

// Peta admin: ketuk peta untuk memindahkan pin lokasi sekolah.
const LazySchoolMap = lazy(() => import('../../components/SchoolMap'));

const TABS = [
  { key: 'identitas', label: 'Logo & Identitas', icon: 'image' },
  { key: 'warna', label: 'Warna Utama', icon: 'palette' },
  { key: 'lokasi', label: 'Lokasi & Peta', icon: 'map-pin' },
  { key: 'sosial', label: 'Media Sosial', icon: 'share' },
] as const;

type TabKey = (typeof TABS)[number]['key'];

const COLOR_PRESETS = [
  { hex: '#E8B923', name: 'Emas (bawaan)' },
  { hex: '#1F6FB2', name: 'Biru Akademik' },
  { hex: '#1E7B4D', name: 'Hijau' },
  { hex: '#C8362D', name: 'Merah' },
  { hex: '#7A2E0B', name: 'Cokelat' },
  { hex: '#6D28D9', name: 'Ungu' },
];

const SOCIAL_FIELDS = [
  { key: 'instagram', label: 'Instagram', icon: 'brand-instagram', placeholder: 'https://instagram.com/akunresmi' },
  { key: 'facebook', label: 'Facebook', icon: 'brand-facebook', placeholder: 'https://facebook.com/akunresmi' },
  { key: 'youtube', label: 'YouTube', icon: 'brand-youtube', placeholder: 'https://youtube.com/@akunresmi' },
  { key: 'tiktok', label: 'TikTok', icon: 'brand-tiktok', placeholder: 'https://tiktok.com/@akunresmi' },
  { key: 'x_twitter', label: 'X (Twitter)', icon: 'brand-x', placeholder: 'https://x.com/akunresmi' },
] as const;

const SETTING_META: Record<string, { label: string; group: string }> = {
  logo_url: { label: 'Logo Sekolah (URL)', group: 'identitas' },
  school_name: { label: 'Nama Resmi Sekolah', group: 'identitas' },
  motto: { label: 'Semboyan Sekolah', group: 'identitas' },
  footer_description: { label: 'Deskripsi Footer', group: 'identitas' },
  brand_primary_color: { label: 'Warna Utama Brand', group: 'identitas' },
  brand_primary_color_enabled: { label: 'Terapkan Warna Utama', group: 'identitas' },
  map_lat: { label: 'Koordinat Latitude', group: 'kontak' },
  map_lng: { label: 'Koordinat Longitude', group: 'kontak' },
  social_order: { label: 'Urutan Media Sosial', group: 'sosial' },
  social_hidden: { label: 'Media Sosial Disembunyikan', group: 'sosial' },
};

export default function BrandAdmin() {
  const { can, me } = useAuth();
  const toast = useToast();
  const { settings: siteSettings, refresh: refreshSite } = useSite();
  const { data, loading, error, reload } = useFetch<any>(can('settings.manage') ? '/api/admin?resource=site_settings&limit=200&sort=id&order=asc' : null);
  const [tab, setTab] = useState<TabKey>('identitas');
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);

  const rows: any[] = data?.data || [];
  const rowIdByKey = useMemo(() => Object.fromEntries(rows.map((r) => [r.key, r.id])), [rows]);
  const isSuper = !!me?.roles?.includes('super_admin');

  // Nilai awal: baris admin bila ada, jatuh kembali ke pengaturan publik.
  useEffect(() => {
    const init: Record<string, string> = {};
    const KEYS = Object.keys(SETTING_META);
    for (const k of KEYS) init[k] = (rows.find((r) => r.key === k)?.value ?? siteSettings[k] ?? '') as string;
    setDraft(init);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const get = (k: string) => draft[k] ?? '';
  const set = (k: string, v: string) => setDraft((d) => ({ ...d, [k]: v }));

  if (!can('settings.manage')) {
    return (
      <Card className="p-8">
        <EmptyState icon="lock" title="Akses ditolak" description="Menu Brand memerlukan izin settings.manage." />
      </Card>
    );
  }

  /** Simpan satu kunci pengaturan: perbarui baris yang ada atau buat baru. */
  const saveSetting = async (key: string, value: string) => {
    const meta = SETTING_META[key];
    setSaving((s) => ({ ...s, [key]: true }));
    try {
      const id = rowIdByKey[key];
      if (id) {
        await put('/api/admin', { resource: 'site_settings', id, value });
      } else {
        await post('/api/admin', { resource: 'site_settings', action: 'create', key, value, label: meta.label, group_name: meta.group });
      }
      toast.success(`"${meta?.label || key}" tersimpan. Perubahan langsung tampil di seluruh situs.`);
      await refreshSite();
      reload();
    } catch (e: any) {
      toast.error(e?.message || 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving((s) => ({ ...s, [key]: false }));
    }
  };

  const uploadLogo = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Logo harus berupa gambar JPG. Unggahan SVG dan tipe lain ditolak.');
      return;
    }
    setUploadingLogo(true);
    try {
      const res = await uploadFile(file, { folder: 'brand', altText: 'Logo resmi sekolah' });
      if (!res.url) throw new Error('Unggahan berhasil tetapi URL publik tidak tersedia.');
      await saveSetting('logo_url', res.url);
      set('logo_url', res.url);
    } catch (e: any) {
      toast.error(e?.message || 'Gagal mengunggah logo.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const socialOrder: string[] = (() => {
    const raw = String(get('social_order') || '').split(',').map((s) => s.trim()).filter(Boolean);
    for (const f of SOCIAL_FIELDS) if (!raw.includes(f.key)) raw.push(f.key);
    return raw.filter((k) => SOCIAL_FIELDS.some((f) => f.key === k));
  })();

  const hiddenSocials = new Set(String(get('social_hidden') || '').split(',').map((s) => s.trim()).filter(Boolean));

  const persistSocial = (order: string[], hidden: Set<string>) => {
    void saveSetting('social_order', order.join(','));
    void saveSetting('social_hidden', Array.from(hidden).join(','));
  };

  const moveSocial = (key: string, dir: -1 | 1) => {
    const order = [...socialOrder];
    const i = order.indexOf(key);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    set('social_order', order.join(','));
    persistSocial(order, hiddenSocials);
  };

  const toggleSocial = (key: string) => {
    const hidden = new Set(hiddenSocials);
    if (hidden.has(key)) hidden.delete(key);
    else hidden.add(key);
    set('social_hidden', Array.from(hidden).join(','));
    persistSocial(socialOrder, hidden);
  };

  const color = String(get('brand_primary_color') || '').trim();
  const colorEnabled = get('brand_primary_color_enabled') !== 'false';
  const validColor = /^#[0-9a-fA-F]{6}$/.test(color);
  const logoUrl = String(get('logo_url') || '').trim();

  const mapLat = Number(get('map_lat'));
  const mapLng = Number(get('map_lng'));
  const validMap = Number.isFinite(mapLat) && Number.isFinite(mapLng);
  const activePin = pin || (validMap ? { lat: mapLat, lng: mapLng } : { lat: -8.4336, lng: 115.6114 });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-navy">Brand Sekolah</h1>
          <p className="mt-1 text-sm text-muted">Isi sekali di sini — logo, nama, semboyan, warna, lokasi, dan media sosial otomatis berubah di header, footer, loading, login, admin, popup, favicon, dan ikon aplikasi.</p>
        </div>
        <div className="flex rounded-xl border border-line bg-white p-1">
          {TABS.map((t) => (
            <button key={t.key} type="button" onClick={() => setTab(t.key)} className={cn('inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-semibold transition-colors', tab === t.key ? 'bg-navy text-white' : 'text-slate-600 hover:bg-softblue hover:text-navy')}>
              <Icon name={t.icon} className="h-3.5 w-3.5" /> {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <Skeleton className="h-64 rounded-3xl" />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {!loading && !error && (
        <>
          {tab === 'identitas' && (
            <div className="grid gap-5 lg:grid-cols-2">
              <Card className="p-6">
                <h2 className="text-lg font-bold text-navy">Logo Sekolah</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">Hanya JPG (maksimal 5 MB). Logo dipakai di header, footer, layar loading, halaman login, admin, popup, favicon, dan ikon aplikasi.</p>
                <div className="mt-4 flex flex-wrap items-center gap-5">
                  <div className="grid h-28 w-28 place-items-center rounded-2xl border border-line bg-mist/60">
                    {uploadingLogo ? <Skeleton className="h-20 w-20 rounded-xl" /> : (
                      <img src={logoUrl || siteSettings.logo_url || '/logo-placeholder.svg'} alt="Pratinjau logo sekolah" className="max-h-24 max-w-24 object-contain" />
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-royal">
                      <Icon name="upload" className="h-4 w-4" /> {uploadingLogo ? 'Mengunggah…' : 'Pilih Logo (JPG)'}
                      <input type="file" accept="image/jpeg" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadLogo(f); e.target.value = ''; }} />
                    </label>
                    <p className="text-[11.5px] leading-relaxed text-muted">Klien otomatis mengompresi dan menghapus data GPS; server memvalidasi ulang isinya.</p>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <h2 className="text-lg font-bold text-navy">Nama & Semboyan</h2>
                <div className="mt-4 space-y-4">
                  <Field label="Nama resmi sekolah" hint={isSuper ? 'Dapat diubah Super Admin.' : 'Nama resmi terkunci — hubungi Super Admin untuk mengubahnya.'}>
                    <Input value={get('school_name')} disabled={!isSuper} onChange={(e) => set('school_name', e.target.value)} placeholder="SMP NEGERI 1 AMLAPURA" />
                  </Field>
                  <Field label="Semboyan / motto">
                    <Input value={get('motto')} onChange={(e) => set('motto', e.target.value)} placeholder="Contoh: Unggul dalam Prestasi, Rendah Hati dalam Perilaku" />
                  </Field>
                  <Field label="Deskripsi footer singkat">
                    <Input value={get('footer_description')} onChange={(e) => set('footer_description', e.target.value)} placeholder="Platform digital resmi sekolah…" />
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" loading={!!saving.motto} onClick={() => void saveSetting('motto', get('motto'))}><Icon name="save" className="h-4 w-4" /> Simpan Semboyan</Button>
                    <Button size="sm" variant="outline" loading={!!saving.footer_description} onClick={() => void saveSetting('footer_description', get('footer_description'))}>Simpan Deskripsi Footer</Button>
                  </div>
                </div>
              </Card>

              {/* Pratinjau langsung: header + footer + loading */}
              <Card className="p-6 lg:col-span-2">
                <h2 className="text-lg font-bold text-navy">Pratinjau Tampilan</h2>
                <p className="mt-1 text-[13px] text-muted">Perubahan logo, nama, semboyan, dan warna langsung tercermin di pratinjau berikut.</p>
                <div className="mt-4 overflow-hidden rounded-2xl border border-line">
                  <div className="flex items-center gap-3 border-b border-line bg-white px-4 py-3" style={colorEnabled && validColor ? { borderBottomColor: color } : undefined}>
                    <img src={logoUrl || siteSettings.logo_url || '/logo-placeholder.svg'} alt="Logo di header" className="h-11 w-11 object-contain" />
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-extrabold text-navy">{get('school_name') || siteSettings.school_name || 'SMP NEGERI 1 AMLAPURA'}</p>
                      <p className="truncate text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: colorEnabled && validColor ? color : '#1F6FB2' }}>Portal Resmi · {get('motto') || siteSettings.motto || 'Semboyan sekolah'}</p>
                    </div>
                  </div>
                  <div className="grid gap-4 bg-navy-deep px-4 py-4 text-white sm:grid-cols-[1fr_1fr]">
                    <div className="flex items-center gap-3">
                      <img src={logoUrl || siteSettings.logo_url || '/logo-placeholder.svg'} alt="Logo di footer" className="h-12 w-12 object-contain" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold">{get('school_name') || siteSettings.school_name || 'SMP NEGERI 1 AMLAPURA'}</p>
                        <p className="truncate text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: colorEnabled && validColor ? color : '#E8B923' }}>{get('motto') || siteSettings.motto || 'Semboyan sekolah'}</p>
                      </div>
                    </div>
                    <div className="grid place-items-center">
                      <div className="relative grid h-20 w-20 place-items-center">
                        <span className="absolute h-20 w-20 rounded-full border-[3px] border-transparent" style={{ borderTopColor: colorEnabled && validColor ? color : '#E8B923', borderRightColor: '#3BA7E0', animation: 'brandloader-putar 1s linear infinite' }} />
                        <img src={logoUrl || siteSettings.logo_url || '/logo-placeholder.svg'} alt="Logo di layar loading" className="h-12 w-12 object-contain" />
                      </div>
                      <p className="mt-1 text-[10px] text-white/60">Layar loading berlogo</p>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {tab === 'warna' && (
            <div className="grid gap-5 lg:grid-cols-2">
              <Card className="p-6">
                <h2 className="text-lg font-bold text-navy">Warna Utama</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">Warna aksen situs (tombol, sorotan, garis). Isi sekali, berubah di semua tempat. Pilih warna cerah agar tetap kontras dengan teks gelap.</p>
                <div className="mt-4 space-y-4">
                  <Toggle checked={colorEnabled} onChange={(v) => { set('brand_primary_color_enabled', v ? 'true' : 'false'); void saveSetting('brand_primary_color_enabled', v ? 'true' : 'false'); }} label="Terapkan warna utama ke seluruh situs" />
                  <div className="flex flex-wrap items-center gap-3">
                    <input type="color" value={validColor ? color : '#E8B923'} onChange={(e) => set('brand_primary_color', e.target.value)} aria-label="Pilih warna utama" className="h-11 w-14 cursor-pointer rounded-xl border border-line bg-white p-1" />
                    <Input className="w-40" value={get('brand_primary_color')} onChange={(e) => set('brand_primary_color', e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`)} placeholder="#E8B923" aria-label="Kode warna hex" />
                    {validColor && (
                      <Button size="sm" loading={!!saving.brand_primary_color} onClick={() => void saveSetting('brand_primary_color', color)}>Simpan Warna</Button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_PRESETS.map((p) => (
                      <button key={p.hex} type="button" onClick={() => { set('brand_primary_color', p.hex); void saveSetting('brand_primary_color', p.hex); }} className={cn('inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-[12px] font-semibold transition-colors', validColor && color.toUpperCase() === p.hex ? 'border-navy bg-softblue text-navy' : 'border-line text-slate-600 hover:bg-mist')} aria-label={`Gunakan warna ${p.name}`}>
                        <span className="h-4 w-4 rounded-full" style={{ background: p.hex }} /> {p.name}
                      </button>
                    ))}
                  </div>
                  {!validColor && color && <Notice tone="warning">Format warna tidak valid. Gunakan kode hex 6 digit, contoh #E8B923.</Notice>}
                </div>
              </Card>
              <Card className="p-6">
                <h2 className="text-lg font-bold text-navy">Pratinjau Aksen</h2>
                <div className="mt-4 space-y-3">
                  <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-bold text-navy" style={{ background: colorEnabled && validColor ? color : '#E8B923' }}>Tombol Aksi</button>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: colorEnabled && validColor ? color : '#1F6FB2' }}>Judul Bagian</p>
                    <div className="mt-2 h-1.5 w-40 rounded-full" style={{ background: colorEnabled && validColor ? color : '#E8B923' }} />
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-muted">Ikon media sosial, sorotan agenda, dan cincin loading juga mengikuti warna ini. Meski begitu, WAF dan keamanan tidak terpengaruh — warna hanya tampilan.</p>
                </div>
              </Card>
            </div>
          )}

          {tab === 'lokasi' && (
            <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
              <Card className="overflow-hidden">
                <h2 className="px-6 pt-6 text-lg font-bold text-navy">Peta Lokasi Sekolah</h2>
                <p className="mt-1 px-6 text-[13px] leading-relaxed text-muted">Peta OpenStreetMap dengan atribusi. Ketuk peta untuk memindahkan pin, lalu simpan koordinatnya.</p>
                <div className="mt-3">
                  <Suspense fallback={<Skeleton className="m-4 h-[360px] rounded-2xl" />}>
                    <LazySchoolMap lat={activePin.lat} lng={activePin.lng} name={siteSettings.school_name || 'SMP Negeri 1 Amlapura'} height="360px" editable onPick={(la, ln) => setPin({ lat: la, lng: ln })} />
                  </Suspense>
                </div>
              </Card>
              <Card className="p-6">
                <h2 className="text-lg font-bold text-navy">Koordinat</h2>
                <div className="mt-4 space-y-4">
                  <Field label="Latitude (garis lintang)" hint="Nilai awal: -8.4336 (Amlapura)">
                    <Input type="number" step="0.000001" value={get('map_lat')} onChange={(e) => set('map_lat', e.target.value)} placeholder="-8.433600" />
                  </Field>
                  <Field label="Longitude (garis bujur)" hint="Nilai awal: 115.6114">
                    <Input type="number" step="0.000001" value={get('map_lng')} onChange={(e) => set('map_lng', e.target.value)} placeholder="115.611400" />
                  </Field>
                  {pin && <Notice tone="gold">Pin baru dari peta: {pin.lat}, {pin.lng}. Klik Simpan untuk menerapkan.</Notice>}
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" loading={!!saving.map_lat || !!saving.map_lng} onClick={async () => {
                      const lat = Number(get('map_lat'));
                      const lng = Number(get('map_lng'));
                      if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
                        toast.error('Koordinat tidak valid. Latitude -90…90, Longitude -180…180.');
                        return;
                      }
                      await saveSetting('map_lat', String(pin?.lat ?? lat));
                      await saveSetting('map_lng', String(pin?.lng ?? lng));
                      setPin(null);
                    }}><Icon name="save" className="h-4 w-4" /> Simpan Koordinat</Button>
                    {validMap && (
                      <a href={directionsUrl(mapLat, mapLng)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-line px-3 text-[12.5px] font-semibold text-navy transition-colors hover:bg-softblue">
                        <Icon name="navigation" className="h-3.5 w-3.5" /> Uji Rute Google Maps
                      </a>
                    )}
                  </div>
                </div>
              </Card>
            </div>
          )}

          {tab === 'sosial' && (
            <Card className="p-6">
              <h2 className="text-lg font-bold text-navy">Media Sosial Resmi</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">Hanya alamat https yang diterima, dibuka di tab baru dengan aman. Akun yang kosong otomatis disembunyikan — jangan mengarang akun resmi. Tampil di header desktop, menu HP, footer, dan halaman Kontak.</p>
              <ul className="mt-5 space-y-3">
                {SOCIAL_FIELDS.map((f) => {
                  const orderIdx = socialOrder.indexOf(f.key);
                  const url = String(get(f.key) || '').trim();
                  const invalid = url !== '' && !isSafeSocialUrl(url);
                  return (
                    <li key={f.key} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white p-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-softblue text-academic"><Icon name={f.icon} className="h-5 w-5" /></span>
                      <div className="min-w-0 flex-1">
                        <Input value={url} onChange={(e) => set(f.key, e.target.value)} placeholder={f.placeholder} aria-label={`URL ${f.label}`} className={invalid ? 'border-rose' : ''} />
                        {invalid && <p className="mt-1 text-[11.5px] font-semibold text-rose">Harus alamat https yang valid, contoh {f.placeholder}</p>}
                      </div>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => moveSocial(f.key, -1)} disabled={orderIdx <= 0} aria-label={`Naikkan urutan ${f.label}`} className="grid h-9 w-9 place-items-center rounded-lg border border-line text-slate-500 transition-colors hover:bg-softblue hover:text-navy disabled:opacity-40"><Icon name="chevron-left" className="h-4 w-4" /></button>
                        <button type="button" onClick={() => moveSocial(f.key, 1)} disabled={orderIdx < 0 || orderIdx >= socialOrder.length - 1} aria-label={`Turunkan urutan ${f.label}`} className="grid h-9 w-9 place-items-center rounded-lg border border-line text-slate-500 transition-colors hover:bg-softblue hover:text-navy disabled:opacity-40"><Icon name="chevron-right" className="h-4 w-4" /></button>
                        <button type="button" onClick={() => void saveSetting(f.key, url)} disabled={invalid} aria-label={`Simpan ${f.label}`} className="grid h-9 w-9 place-items-center rounded-lg bg-navy text-white transition-colors hover:bg-royal disabled:opacity-40"><Icon name="save" className="h-4 w-4" /></button>
                      </div>
                      <div className="ml-auto">
                        <Toggle checked={!hiddenSocials.has(f.key)} onChange={() => toggleSocial(f.key)} label="Tampil" />
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-4 text-[12px] text-muted">Ikon dengan label aksesibilitas dibuka memakai rel="noopener noreferrer". Urutan diatur tombol panah; sakelar "Tampil" menyembunyikan akun tanpa menghapus URL.</p>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
