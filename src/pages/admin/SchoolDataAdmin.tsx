import { useEffect, useMemo, useState } from 'react';
import Seo from '../../components/Seo';
import Icon from '../../components/Icon';
import { Badge, Button, Card, Field, Input, Notice, PageHero, Skeleton, Tabs, Toggle, UploadButton, useToast } from '../../components/ui';
import ResourceManager from '../../components/ResourceManager';
import { RESOURCE_CONFIGS } from '../../admin/resourceConfigs';
import { get, post, put } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { fmtDate as fmtDateRaw } from '../../lib/format';
const fmtDateTime = (v?: string | null) => fmtDateRaw(v, true);

/**
 * Admin → Data Sekolah (Dapodik).
 * Tab: Profil (identitas, foto kepsek, pin peta, WhatsApp) · Siswa & PTK
 * (jumlah + riwayat + saklar Otomatis/Manual + status sinkron) · Sarana
 * (ruang + kondisi + foto) · Indikator kualitas.
 *
 * Semua perubahan tersimpan ke tabel school_* (sql/01_skema.sql). Sebelum SQL
 * dijalankan, halaman tetap terbuka dan menyimpan apa yang bisa (site_settings).
 */

type SchoolRes = {
  dbReady: boolean;
  profile: Record<string, any> | null;
  stats: Record<string, any> | null;
  statsHistory: any[];
  statsMode: string;
  latestDapodik: Record<string, any> | null;
  latestManual: Record<string, any> | null;
  syncLast: string | null;
  facilities: any[];
  indicators: any[];
};

const PROFILE_FORM: { key: string; label: string; hint?: string; span?: boolean }[] = [
  { key: 'nama', label: 'Nama sekolah' },
  { key: 'npsn', label: 'NPSN' },
  { key: 'jenjang', label: 'Jenjang', hint: 'SMP' },
  { key: 'status', label: 'Status', hint: 'Negeri' },
  { key: 'akreditasi', label: 'Akreditasi', hint: 'A' },
  { key: 'kepala_sekolah', label: 'Kepala sekolah' },
  { key: 'kepemilikan', label: 'Kepemilikan', hint: 'Pemerintah Daerah' },
  { key: 'sk_pendirian', label: 'SK Pendirian' },
  { key: 'sk_izin_operasional', label: 'SK Izin Operasional', span: true },
  { key: 'alamat', label: 'Alamat lengkap', span: true },
  { key: 'telepon', label: 'Telepon' },
  { key: 'email', label: 'Email' },
  { key: 'whatsapp', label: 'Nomor WhatsApp resmi', hint: 'Format 62xxx. Tombol WhatsApp hanya tampil di publik bila diisi.' },
  { key: 'lat', label: 'Latitude pin peta', hint: 'Koordinat resmi: -8.4336' },
  { key: 'lng', label: 'Longitude pin peta', hint: 'Koordinat resmi: 115.6114' },
  { key: 'listrik', label: 'Sumber listrik', hint: 'PLN, 13.200 VA' },
  { key: 'internet', label: 'Akses internet', hint: 'Telkomsel, wireless dedicated, 15 Mbps' },
  { key: 'bosp', label: 'Menerima BOSP', hint: 'Ya / Tidak' },
];

const PROFILE_DEFAULTS: Record<string, string> = {
  nama: 'SMP Negeri 1 Amlapura',
  npsn: '50102776',
  jenjang: 'SMP',
  status: 'Negeri',
  akreditasi: 'A',
  kepala_sekolah: 'I Gusti Bagus Putra',
  kepemilikan: 'Pemerintah Daerah',
  sk_pendirian: '5145/B/III/1956',
  sk_izin_operasional: 'Peraturan Bupati Karangasem Nomor 4 Tahun 2026 (17-03-2026)',
  alamat: 'Jl. Ngurah Rai Amlapura, Susuan, Kec. Karangasem, Kab. Karangasem, Bali 80811',
  lat: '-8.4336',
  lng: '115.6114',
  listrik: 'PLN, 13.200 VA',
  internet: 'Telkomsel, wireless dedicated, 15 Mbps',
  bosp: 'Ya',
};

const num = (v: any, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

export default function SchoolDataAdmin() {
  const { can } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('profil');
  const { data, loading, error, reload } = { ...useSchoolData() };

  const profile = data?.profile || {};
  const [form, setForm] = useState<Record<string, string>>({});
  const [photo, setPhoto] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const stats = data?.stats || null;
  const [statForm, setStatForm] = useState({ semester: '', siswa_l: '', siswa_p: '', rombel: '', guru: '', tendik: '' });
  const [savingStats, setSavingStats] = useState(false);
  const mode = data?.statsMode || 'auto';

  useEffect(() => {
    const f: Record<string, string> = {};
    for (const def of PROFILE_FORM) f[def.key] = String(profile[def.key] ?? PROFILE_DEFAULTS[def.key] ?? '');
    setForm(f);
    setPhoto(String(profile.foto_kepsek_url || ''));
  }, [data?.profile]);

  useEffect(() => {
    if (stats) {
      setStatForm({
        semester: String(stats.semester || ''),
        siswa_l: String(stats.siswa_l ?? ''),
        siswa_p: String(stats.siswa_p ?? ''),
        rombel: String(stats.rombel ?? ''),
        guru: String(stats.guru ?? ''),
        tendik: String(stats.tendik ?? ''),
      });
    } else {
      setStatForm({ semester: 'Ganjil 2026/2027', siswa_l: '457', siswa_p: '491', rombel: '29', guru: '43', tendik: '14' });
    }
  }, [data?.stats]);

  const saveProfile = async () => {
    setSavingProfile(true);
    try {
      await put('/api/school', { section: 'profile', ...form, foto_kepsek_url: photo, npsn: form.npsn || '50102776' });
      toast.success('Profil sekolah tersimpan dan langsung tampil di halaman Data Sekolah.');
      reload();
    } catch (e: any) {
      toast.error(e?.message || 'Gagal menyimpan profil.');
    } finally {
      setSavingProfile(false);
    }
  };

  const saveStats = async () => {
    setSavingStats(true);
    try {
      await post('/api/school', { action: 'stats', ...statForm });
      toast.success('Statistik manual tersimpan sebagai riwayat baru.');
      reload();
    } catch (e: any) {
      toast.error(e?.message || 'Gagal menyimpan statistik.');
    } finally {
      setSavingStats(false);
    }
  };

  const switchMode = async (next: 'auto' | 'manual') => {
    try {
      await post('/api/school', { action: 'stats_mode', mode: next });
      toast.success(next === 'auto' ? 'Sumber angka: Otomatis (kiriman Dapodik menimpa tampilan).' : 'Sumber angka: Manual (kiriman Dapodik disimpan tetapi tidak menimpa).');
      reload();
    } catch (e: any) {
      toast.error(e?.message || 'Gagal mengubah saklar.');
    }
  };

  const syncLast = data?.syncLast ? new Date(data.syncLast) : null;
  const stale = syncLast ? Date.now() - syncLast.getTime() > 24 * 3600 * 1000 : true;
  const totalNow = Number(statForm.siswa_l || 0) + Number(statForm.siswa_p || 0);
  const statPreview = [
    { label: 'Peserta didik', value: totalNow },
    { label: 'Guru', value: Number(statForm.guru || 0) },
    { label: 'Tendik', value: Number(statForm.tendik || 0) },
    { label: 'Rombel', value: Number(statForm.rombel || 0) },
    { label: 'Total PTK', value: Number(statForm.guru || 0) + Number(statForm.tendik || 0) },
  ];

  return (
    <>
      <Seo title="Data Sekolah (Dapodik) — Admin" noindex />
      <PageHero
        title="Data Sekolah (Dapodik)"
        subtitle="Data resmi sekolah sesuai Dapodik Semester Ganjil 2026/2027. Data di sini tampil di halaman publik /data-sekolah dan kartu angka beranda."
        crumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Data Sekolah' }]}
      />

      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            tabs={[
              { key: 'profil', label: 'Profil' },
              { key: 'warga', label: 'Siswa & PTK' },
              { key: 'sarana', label: 'Sarana' },
              { key: 'indikator', label: 'Indikator' },
            ]}
            active={tab}
            onChange={setTab}
          />
          {!data?.dbReady && <Badge tone="gold" dot>Skema SQL belum dijalankan — tabel school_* tidak ada</Badge>}
        </div>

        {error && <Notice tone="warning">{error}</Notice>}

        {/* ============================= PROFIL ============================= */}
        {tab === 'profil' && (
          <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
            <Card className="p-6 sm:p-8">
              {loading ? (
                <div className="grid gap-4 sm:grid-cols-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)}</div>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {PROFILE_FORM.map((def) => (
                      <Field key={def.key} label={def.label} hint={def.hint} className={def.span ? 'sm:col-span-2' : ''}>
                        <Input
                          value={form[def.key] ?? ''}
                          onChange={(e) => setForm((f) => ({ ...f, [def.key]: e.target.value }))}
                          inputMode={def.key === 'lat' || def.key === 'lng' ? 'decimal' : undefined}
                        />
                      </Field>
                    ))}
                  </div>
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <Button size="md" loading={savingProfile} onClick={saveProfile} disabled={!can('profile.manage')}>
                      <Icon name="save" className="h-4 w-4" /> Simpan Profil
                    </Button>
                    <p className="text-[13px] text-muted">Pratinjau langsung tersedia di halaman publik <a className="font-semibold text-academic hover:underline" href="/data-sekolah" target="_blank" rel="noreferrer">/data-sekolah</a>.</p>
                  </div>
                </>
              )}
            </Card>
            <div className="space-y-5">
              <Card className="p-6 text-center">
                <p className="text-[13px] font-bold uppercase tracking-wide text-academic">Foto Kepala Sekolah</p>
                {photo ? (
                  <img src={photo} alt="Kepala sekolah" className="mx-auto mt-3 aspect-[4/5] w-40 rounded-2xl object-cover shadow-[var(--shadow-card)]" />
                ) : (
                  <div className="mx-auto mt-3 flex aspect-[4/5] w-40 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-navy via-royal to-academic text-white">
                    <span className="font-display text-5xl font-black text-gold/90">{(form.kepala_sekolah || 'K').slice(0, 1)}</span>
                    <span className="mt-2 text-[12px] text-white/70">Inisial sementara</span>
                  </div>
                )}
                <div className="mt-4 space-y-2">
                  <UploadButton
                    folder="profil"
                    scope="public"
                    accept="image/*"
                    aspect={4 / 5}
                    label="Unggah foto kepala sekolah"
                    onUploaded={(url: string) => {
                      setPhoto(url);
                      toast.success('Foto terunggah. Jangan lupa Simpan Profil.');
                    }}
                  />
                  {photo && (
                    <Button variant="outline" size="sm" className="w-full" onClick={() => setPhoto('')}>
                      <Icon name="trash" className="h-4 w-4" /> Hapus foto (kembali ke inisial)
                    </Button>
                  )}
                </div>
              </Card>
              <Card className="p-6">
                <p className="text-[13px] font-bold uppercase tracking-wide text-academic">Pin Peta & Kontak Cepat</p>
                <div className="mt-3 overflow-hidden rounded-2xl border border-line">
                  <iframe
                    title="Pratinjau peta admin"
                    src={`https://maps.google.com/maps?q=${form.lat || '-8.4336'},${form.lng || '115.6114'}&z=16&output=embed`}
                    className="h-44 w-full"
                    loading="lazy"
                  />
                </div>
                <p className="mt-3 text-[13px] leading-relaxed text-muted">Geser pin: ubah nilai Latitude/Longitude di form (klik kanan di Google Maps untuk menyalin koordinat titik baru). Dapodik menandai petanya gagal tampil, jadi cocokkan titik dengan alamat.</p>
              </Card>
            </div>
          </div>
        )}

        {/* ========================== SISWA & PTK =========================== */}
        {tab === 'warga' && (
          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <Card className="p-6 sm:p-8">
              <p className="text-[13px] font-bold uppercase tracking-wide text-academic">Jumlah Saat Ini</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Semester" hint="Contoh: Ganjil 2026/2027">
                  <Input value={statForm.semester} onChange={(e) => setStatForm((f) => ({ ...f, semester: e.target.value }))} />
                </Field>
                <div />
                <Field label="Peserta didik laki-laki">
                  <Input type="number" min={0} value={statForm.siswa_l} onChange={(e) => setStatForm((f) => ({ ...f, siswa_l: e.target.value }))} />
                </Field>
                <Field label="Peserta didik perempuan">
                  <Input type="number" min={0} value={statForm.siswa_p} onChange={(e) => setStatForm((f) => ({ ...f, siswa_p: e.target.value }))} />
                </Field>
                <Field label="Rombongan belajar">
                  <Input type="number" min={0} value={statForm.rombel} onChange={(e) => setStatForm((f) => ({ ...f, rombel: e.target.value }))} />
                </Field>
                <Field label="Guru">
                  <Input type="number" min={0} value={statForm.guru} onChange={(e) => setStatForm((f) => ({ ...f, guru: e.target.value }))} />
                </Field>
                <Field label="Tenaga kependidikan">
                  <Input type="number" min={0} value={statForm.tendik} onChange={(e) => setStatForm((f) => ({ ...f, tendik: e.target.value }))} />
                </Field>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button size="md" loading={savingStats} onClick={saveStats} disabled={!can('profile.manage')}>
                  <Icon name="save" className="h-4 w-4" /> Simpan sebagai Riwayat Manual
                </Button>
              </div>
              <p className="mt-3 text-[13px] leading-relaxed text-muted">
                Total dihitung otomatis: peserta didik = laki-laki + perempuan; PTK = guru + tendik. Simpanan masuk ke riwayat dan dipakai
                saat saklar berada pada posisi Manual.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {statPreview.map((s) => (
                  <div key={s.label} className="rounded-xl bg-tint px-3 py-2.5 text-center">
                    <p className="font-display text-xl font-bold text-navy">{s.value}</p>
                    <p className="text-[11px] font-semibold text-muted">{s.label}</p>
                  </div>
                ))}
              </div>
            </Card>

            <div className="space-y-5">
              <Card className="p-6">
                <p className="text-[13px] font-bold uppercase tracking-wide text-academic">Saklar Sumber Angka</p>
                <div className="mt-3 space-y-3">
                  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3">
                    <span className="min-w-0">
                      <span className="block text-[14px] font-bold text-navy">Otomatis (Dapodik)</span>
                      <span className="block text-[12.5px] text-muted">Kiriman jembatan langsung menimpa angka yang tampil.</span>
                    </span>
                    <input type="radio" name="stats_mode" checked={mode === 'auto'} onChange={() => switchMode('auto')} className="h-4 w-4 accent-[#24558A]" aria-label="Sumber otomatis" />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3">
                    <span className="min-w-0">
                      <span className="block text-[14px] font-bold text-navy">Manual</span>
                      <span className="block text-[12.5px] text-muted">Kiriman Dapodik tetap disimpan, tetapi tidak menimpa tampilan.</span>
                    </span>
                    <input type="radio" name="stats_mode" checked={mode === 'manual'} onChange={() => switchMode('manual')} className="h-4 w-4 accent-[#24558A]" aria-label="Sumber manual" />
                  </label>
                </div>
              </Card>

              <Card className="p-6">
                <p className="text-[13px] font-bold uppercase tracking-wide text-academic">Status Sinkron Dapodik</p>
                {syncLast ? (
                  <div className="mt-3 space-y-2 text-[13.5px]">
                    <p className="flex items-center gap-2 text-navy"><Icon name="clock" className="h-4 w-4 text-academic" /> Terakhir menerima kiriman: {fmtDateTime(data?.syncLast)}</p>
                    {stale ? (
                      <Notice tone="warning">Lebih dari 24 jam tidak ada kiriman. Pastikan komputer sekolah menyala, Dapodik berjalan, dan Task Scheduler aktif.</Notice>
                    ) : (
                      <Notice tone="info">Sinkronisasi berjalan normal.</Notice>
                    )}
                    {data?.latestDapodik && (
                      <p className="text-muted">
                        Kiriman terakhir (Dapodik): {num(data.latestDapodik.siswa_l) + num(data.latestDapodik.siswa_p)} murid, {num(data.latestDapodik.rombel)} rombel, {num(data.latestDapodik.guru)} guru, {num(data.latestDapodik.tendik)} tendik — semester {data.latestDapodik.semester}.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="mt-3">
                    <Notice tone="gold">
                      Belum pernah menerima kiriman. Jalankan <code className="rounded bg-mist px-1">scripts/sync_dapodik.py</code> di komputer sekolah
                      (petunjuk: <code className="rounded bg-mist px-1">docs/DAPodik_SYNC.md</code>). Angka resmi di bawah tetap tampil di publik.
                    </Notice>
                  </div>
                )}
              </Card>

              <Card className="p-6">
                <p className="text-[13px] font-bold uppercase tracking-wide text-academic">Riwayat Perubahan</p>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[420px] text-[13.5px]">
                    <thead>
                      <tr className="text-left text-muted">
                        <th className="py-2 pr-2 font-semibold">Semester</th>
                        <th className="py-2 pr-2 font-semibold">Murid</th>
                        <th className="py-2 pr-2 font-semibold">Rombel</th>
                        <th className="py-2 pr-2 font-semibold">PTK</th>
                        <th className="py-2 font-semibold">Sumber</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data?.statsHistory || []).map((r, i) => (
                        <tr key={r.id ?? i} className="border-t border-line/70">
                          <td className="py-2 pr-2 font-semibold text-navy">{r.semester}</td>
                          <td className="py-2 pr-2">{num(r.siswa_l) + num(r.siswa_p)}</td>
                          <td className="py-2 pr-2">{num(r.rombel)}</td>
                          <td className="py-2 pr-2">{num(r.guru) + num(r.tendik)}</td>
                          <td className="py-2"><Badge tone={r.sumber === 'dapodik' ? 'blue' : 'gold'}>{r.sumber === 'dapodik' ? 'Dapodik' : 'Manual'}</Badge></td>
                        </tr>
                      ))}
                      {!(data?.statsHistory || []).length && (
                        <tr><td colSpan={5} className="py-3 text-muted">Belum ada riwayat. Statistik resmi awal (Dapodik, 21 Desember 2026) tampil sebagai fallback.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* ============================= SARANA ============================= */}
        {tab === 'sarana' && <ResourceManager config={RESOURCE_CONFIGS.school_facilities} />}

        {/* =========================== INDIKATOR =========================== */}
        {tab === 'indikator' && <ResourceManager config={RESOURCE_CONFIGS.school_indicators} />}
      </div>
    </>
  );
}

/** Hook kecil untuk memuat data /api/school (dipakai halaman ini). */
function useSchoolData() {
  const [state, setState] = useState<{ data: SchoolRes | null; loading: boolean; error: string | null }>({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    get<SchoolRes>('/api/school')
      .then((d) => alive && setState({ data: d, loading: false, error: null }))
      .catch((e) => alive && setState({ data: null, loading: false, error: e?.message || 'Gagal memuat data.' }));
    return () => {
      alive = false;
    };
  }, [tick]);
  return { data: state.data, loading: state.loading, error: state.error, reload: () => setTick((t) => t + 1) };
}
