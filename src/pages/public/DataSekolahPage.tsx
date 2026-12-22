import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../../components/Seo';
import Icon from '../../components/Icon';
import CountUp from '../../components/CountUp';
import { Badge, Card, PageHero, SectionHeading, Tabs } from '../../components/ui';
import { useFetch } from '../../lib/hooks';
import { useSite } from '../../contexts/SiteContext';
import {
  CONDITION_COLORS,
  CONDITION_LABELS,
  DAPODIK_META,
  INDICATOR_COLUMNS,
  INDICATOR_TOTAL,
  SCHOOL_FACILITIES,
  SCHOOL_INDICATORS,
  SCHOOL_PROFILE,
  SCHOOL_STATS,
  type FacilityRow,
  type IndicatorRow,
} from '../../data/dapodik';

/**
 * Halaman "Data Sekolah" — menampilkan data resmi Dapodik (Semester Ganjil
 * 2026/2027, diperbarui 21 Desember 2026): identitas, peserta didik & PTK,
 * sarana + kondisi ruang, dan indikator kualitas data.
 *
 * Urutan sumber: tabel school_* di Supabase (bisa diedit admin) → fallback
 * konstanta resmi di src/data/dapodik.ts. Halaman ini tidak pernah menampilkan
 * "Menunggu data".
 */

type SchoolRes = {
  profile: Record<string, any> | null;
  stats: Record<string, any> | null;
  facilities: any[] | null;
  indicators: any[] | null;
  settings: Record<string, string> | null;
  dbReady: boolean;
};

const num = (v: any, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

function Bar({ pct, color }: { pct: number; color: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/70" role="presentation">
      <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(2, Math.min(100, pct))}%`, backgroundColor: color }} />
    </div>
  );
}

function StatBlock({ value, label, suffix }: { value: number; label: string; suffix?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4 text-center shadow-[var(--shadow-card)] sm:p-5">
      <dd className="font-display text-[30px] font-bold leading-none text-navy sm:text-[36px]">
        <CountUp value={value} />
        {suffix && <span className="text-[20px] font-semibold text-academic">{suffix}</span>}
      </dd>
      <dt className="mt-1.5 text-[12.5px] font-semibold uppercase tracking-wide text-muted">{label}</dt>
    </div>
  );
}

export default function DataSekolahPage() {
  const { data } = useFetch<SchoolRes>('/api/content?resource=school');
  const { settings } = useSite();
  const [tab, setTab] = useState('identitas');
  const [lightbox, setLightbox] = useState<string | null>(null);

  const profile = useMemo(() => {
    const p = data?.profile || {};
    return {
      name: p.nama || settings.school_name || SCHOOL_PROFILE.name,
      npsn: p.npsn || SCHOOL_PROFILE.npsn,
      level: p.jenjang || SCHOOL_PROFILE.level,
      status: p.status || SCHOOL_PROFILE.status,
      accreditation: p.akreditasi || SCHOOL_PROFILE.accreditation,
      principal: p.kepala_sekolah || SCHOOL_PROFILE.principal,
      principalPhoto: p.foto_kepsek_url || settings.principal_photo || '',
      ownership: p.kepemilikan || SCHOOL_PROFILE.ownership,
      skPendirian: p.sk_pendirian || SCHOOL_PROFILE.sk_pendirian,
      skIzin: p.sk_izin_operasional || SCHOOL_PROFILE.sk_izin_operasional,
      address: p.alamat || settings.address || SCHOOL_PROFILE.address,
      lat: p.lat != null ? num(p.lat, SCHOOL_PROFILE.lat) : SCHOOL_PROFILE.lat,
      lng: p.lng != null ? num(p.lng, SCHOOL_PROFILE.lng) : SCHOOL_PROFILE.lng,
      phone: p.telepon || settings.phone || SCHOOL_PROFILE.phone,
      email: p.email || settings.email || SCHOOL_PROFILE.email,
      whatsapp: p.whatsapp || settings.whatsapp || '',
      electricity: p.listrik || SCHOOL_PROFILE.electricity,
      internet: p.internet || SCHOOL_PROFILE.internet,
      bosp: p.bosp || SCHOOL_PROFILE.bosp,
    };
  }, [data, settings]);

  const stats = useMemo(() => {
    const s = data?.stats || {};
    const l = s.siswa_l != null ? num(s.siswa_l, SCHOOL_STATS.studentsMale) : SCHOOL_STATS.studentsMale;
    const f = s.siswa_p != null ? num(s.siswa_p, SCHOOL_STATS.studentsFemale) : SCHOOL_STATS.studentsFemale;
    return {
      male: l,
      female: f,
      students: s.siswa_l != null ? l + f : SCHOOL_STATS.students,
      rombel: s.rombel != null ? num(s.rombel, SCHOOL_STATS.rombel) : SCHOOL_STATS.rombel,
      teachers: s.guru != null ? num(s.guru, SCHOOL_STATS.teachers) : SCHOOL_STATS.teachers,
      staff: s.tendik != null ? num(s.tendik, SCHOOL_STATS.staff) : SCHOOL_STATS.staff,
      semester: s.semester || DAPODIK_META.semester,
    };
  }, [data]);

  const facilities: (FacilityRow & { photos?: string[] })[] = useMemo(() => {
    const rows = (data?.facilities || []).filter((r: any) => r && r.nama);
    if (!rows.length) return SCHOOL_FACILITIES.map((f) => ({ ...f }));
    return rows.map((r: any) => ({
      name: r.nama,
      total: num(r.jumlah, 1),
      baik: num(r.baik),
      ringan: num(r.ringan),
      sedang: num(r.sedang),
      berat: num(r.berat),
      desc: r.deskripsi || SCHOOL_FACILITIES.find((f) => f.name === r.nama)?.desc || '',
      icon: SCHOOL_FACILITIES.find((f) => f.name === r.nama)?.icon || 'school',
      photos: (r.foto_urls || []).filter(Boolean),
    }));
  }, [data]);

  const indicators: IndicatorRow[] = useMemo(() => {
    const rows = (data?.indicators || []).filter((r: any) => r && r.nama);
    if (!rows.length) return [...SCHOOL_INDICATORS];
    return rows.map((r: any) => ({ name: r.nama, kelengkapan: num(r.kelengkapan), validitas: num(r.validitas), mutakhir: num(r.mutakhir) }));
  }, [data]);

  const identitasRows: { label: string; value: string }[] = [
    { label: 'Nama Sekolah', value: profile.name },
    { label: 'NPSN', value: profile.npsn },
    { label: 'Bentuk Pendidikan / Status', value: `${profile.level} / ${profile.status}` },
    { label: 'Akreditasi', value: profile.accreditation },
    { label: 'Kepala Sekolah', value: profile.principal },
    { label: 'Kepemilikan', value: profile.ownership },
    { label: 'SK Pendirian', value: profile.skPendirian },
    { label: 'SK Izin Operasional', value: profile.skIzin },
    { label: 'Alamat', value: profile.address },
    { label: 'Koordinat', value: `${profile.lat}, ${profile.lng}` },
    { label: 'Telepon', value: profile.phone },
    { label: 'Email', value: profile.email },
    { label: 'Sumber Listrik', value: profile.electricity },
    { label: 'Akses Internet', value: profile.internet },
    { label: 'Menerima BOSP', value: profile.bosp },
  ];

  const genderTotal = Math.max(1, stats.male + stats.female);
  const conditionTotals = facilities.reduce(
    (acc, f) => ({ baik: acc.baik + f.baik, ringan: acc.ringan + f.ringan, sedang: acc.sedang + f.sedang, berat: acc.berat + f.berat }),
    { baik: 0, ringan: 0, sedang: 0, berat: 0 }
  );
  const roomTotal = Math.max(1, conditionTotals.baik + conditionTotals.ringan + conditionTotals.sedang + conditionTotals.berat);

  const mapsUrl = `https://www.google.com/maps?q=${profile.lat},${profile.lng}`;
  const dirUrl = `https://www.google.com/maps/dir/?api=1&destination=${profile.lat},${profile.lng}`;
  const telHref = `tel:${(profile.phone || '').replace(/[^\d+]/g, '')}`;

  return (
    <>
      <Seo title="Data Sekolah — SMP Negeri 1 Amlapura" description="Data resmi SMP Negeri 1 Amlapura dari Dapodik: identitas, peserta didik, PTK, sarana, kondisi ruang, dan indikator kualitas data." />
      <PageHero
        title="Data Sekolah"
        subtitle={`Profil resmi dan data pokok pendidikan SMP Negeri 1 Amlapura. Semester ${DAPODIK_META.semester}.`}
        crumbs={[{ label: 'Beranda', to: '/' }, { label: 'Data Sekolah' }]}
      />

      <div className="container-school space-y-10 py-10 sm:py-14">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            tabs={[
              { key: 'identitas', label: 'Identitas' },
              { key: 'warga', label: 'Siswa & PTK' },
              { key: 'sarana', label: 'Sarana' },
              { key: 'transparansi', label: 'Transparansi Data' },
            ]}
            active={tab}
            onChange={setTab}
          />
          <Badge tone="gold" dot>
            Sumber: Dapodik, {DAPODIK_META.updated}
          </Badge>
        </div>

        {/* ============================ IDENTITAS ============================ */}
        {tab === 'identitas' && (
          <section className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]" data-reveal>
            <Card className="overflow-hidden p-0">
              <table className="w-full border-collapse text-[15px]">
                <tbody>
                  {identitasRows.map((r, i) => (
                    <tr key={r.label} className={i % 2 ? 'bg-tint/60' : 'bg-white'}>
                      <th scope="row" className="w-[40%] border-b border-line px-4 py-3 text-left align-top text-[13px] font-bold uppercase tracking-wide text-muted sm:px-5">{r.label}</th>
                      <td className="border-b border-line px-4 py-3 align-top font-medium leading-relaxed break-words text-navy sm:px-5">{r.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <div className="space-y-5">
              <Card className="p-5 text-center">
                {profile.principalPhoto ? (
                  <img src={profile.principalPhoto} alt={`Kepala Sekolah ${profile.principal}`} className="mx-auto aspect-[4/5] w-40 rounded-2xl object-cover shadow-[var(--shadow-card)]" loading="lazy" />
                ) : (
                  <div className="mx-auto flex aspect-[4/5] w-40 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-navy via-royal to-academic text-white">
                    <span className="font-display text-5xl font-black text-gold/90">{profile.principal.slice(0, 1)}</span>
                    <span className="mt-2 h-px w-10 bg-gold/70" />
                  </div>
                )}
                <p className="mt-4 text-[16px] font-bold text-navy">{profile.principal}</p>
                <p className="text-[13px] text-muted">Kepala Sekolah</p>
              </Card>
              <Card className="p-5">
                <p className="text-[13px] font-bold uppercase tracking-wide text-academic">Peta Lokasi</p>
                <div className="mt-3 overflow-hidden rounded-2xl border border-line">
                  <iframe
                    title="Peta lokasi SMP Negeri 1 Amlapura"
                    src={`https://maps.google.com/maps?q=${profile.lat},${profile.lng}&z=16&output=embed`}
                    className="h-56 w-full"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
                <p className="mt-3 text-[13px] leading-relaxed text-muted">{profile.address}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a href={telHref} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-navy px-3.5 text-[13px] font-semibold text-white hover:bg-royal"><Icon name="phone" className="h-4 w-4" /> Telepon</a>
                  <a href={`mailto:${profile.email}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line px-3.5 text-[13px] font-semibold text-navy hover:bg-softblue"><Icon name="mail" className="h-4 w-4" /> Email</a>
                  <a href={dirUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line px-3.5 text-[13px] font-semibold text-navy hover:bg-softblue"><Icon name="navigation" className="h-4 w-4" /> Petunjuk Arah</a>
                  {profile.whatsapp && (
                    <a href={`https://wa.me/${profile.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line px-3.5 text-[13px] font-semibold text-navy hover:bg-softblue"><Icon name="message-circle" className="h-4 w-4" /> WhatsApp</a>
                  )}
                </div>
              </Card>
            </div>
          </section>
        )}

        {/* ========================== SISWA & PTK =========================== */}
        {tab === 'warga' && (
          <section className="space-y-8" data-reveal>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              <StatBlock value={stats.students} label="Peserta Didik" />
              <StatBlock value={stats.teachers} label="Guru" />
              <StatBlock value={stats.staff} label="Tenaga Kependidikan" />
              <StatBlock value={stats.rombel} label="Rombongan Belajar" />
              <StatBlock value={stats.teachers + stats.staff} label="Total PTK" />
            </div>
            <Card className="p-6 sm:p-8">
              <SectionHeading eyebrow="Komposisi" title="Peserta Didik Menurut Jenis Kelamin" />
              <div className="mt-5 flex h-9 w-full overflow-hidden rounded-2xl">
                <div className="flex items-center justify-start bg-academic pl-3 text-[12.5px] font-bold text-white transition-[width] duration-700" style={{ width: `${(stats.male / genderTotal) * 100}%` }}>
                  Laki-laki {stats.male}
                </div>
                <div className="flex items-center justify-end bg-gold pr-3 text-[12.5px] font-bold text-navy transition-[width] duration-700" style={{ width: `${(stats.female / genderTotal) * 100}%` }}>
                  Perempuan {stats.female}
                </div>
              </div>
              <p className="mt-4 text-[14px] leading-relaxed text-slate-600">
                Rincian: {stats.male} laki-laki dan {stats.female} perempuan, total {stats.students} peserta didik pada {stats.rombel} rombongan belajar
                ({stats.male + stats.female > 0 ? Math.round((stats.male + stats.female) / Math.max(1, stats.rombel)) : 0} murid per rombel rata-rata).
              </p>
              <p className="mt-2 text-[13px] text-muted">Semester: {stats.semester}</p>
            </Card>
            <Card className="p-6 sm:p-8">
              <SectionHeading eyebrow="PTK" title="Guru & Tenaga Kependidikan" />
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-tint p-5">
                  <p className="font-display text-4xl font-bold text-navy"><CountUp value={stats.teachers} /></p>
                  <p className="mt-1 text-[13.5px] font-semibold text-muted">Guru</p>
                  <Bar pct={(stats.teachers / Math.max(1, stats.teachers + stats.staff)) * 100} color="#24558A" />
                </div>
                <div className="rounded-2xl bg-tint p-5">
                  <p className="font-display text-4xl font-bold text-navy"><CountUp value={stats.staff} /></p>
                  <p className="mt-1 text-[13.5px] font-semibold text-muted">Tenaga Kependidikan</p>
                  <Bar pct={(stats.staff / Math.max(1, stats.teachers + stats.staff)) * 100} color="#E8B923" />
                </div>
                <div className="rounded-2xl bg-tint p-5">
                  <p className="font-display text-4xl font-bold text-navy"><CountUp value={stats.rombel} /></p>
                  <p className="mt-1 text-[13.5px] font-semibold text-muted">Rombongan Belajar</p>
                  <Bar pct={100} color="#2E9E6B" />
                </div>
              </div>
              <p className="mt-5 text-[14px] text-slate-600">
                Direktori nama guru dan staf yang diizinkan tampil tersedia di halaman <Link to="/warga-sekolah" className="font-semibold text-academic hover:underline">Warga Sekolah</Link>.
                Data pribadi murid (NISN, NIK, alamat) tidak ditampilkan di situs publik.
              </p>
            </Card>
          </section>
        )}

        {/* ============================= SARANA ============================= */}
        {tab === 'sarana' && (
          <section className="space-y-8" data-reveal>
            <Card className="p-6 sm:p-8">
              <SectionHeading eyebrow="Rekapitulasi" title="Kondisi Ruang Keseluruhan" description={`Total ${roomTotal} ruang tercatat pada Dapodik.`} />
              <div className="mt-6 space-y-4">
                {(['baik', 'ringan', 'sedang', 'berat'] as const).map((k) => (
                  <div key={k}>
                    <div className="flex items-center justify-between text-[13.5px] font-semibold text-navy">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CONDITION_COLORS[k] }} />
                        {CONDITION_LABELS[k]}
                      </span>
                      <span className="text-muted">{conditionTotals[k]} ruang · {Math.round((conditionTotals[k] / roomTotal) * 100)}%</span>
                    </div>
                    <div className="mt-1.5"><Bar pct={(conditionTotals[k] / roomTotal) * 100} color={CONDITION_COLORS[k]} /></div>
                  </div>
                ))}
              </div>
            </Card>

            <div className="overflow-hidden rounded-[2rem] border border-line bg-white shadow-[var(--shadow-card)]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-[14.5px]">
                  <caption className="sr-only">Sarana dan kondisi ruang SMP Negeri 1 Amlapura</caption>
                  <thead>
                    <tr className="bg-navy text-left text-white">
                      <th scope="col" className="px-4 py-3 font-semibold">Ruang</th>
                      <th scope="col" className="px-3 py-3 text-center font-semibold">Jumlah</th>
                      <th scope="col" className="px-3 py-3 text-center font-semibold">Baik</th>
                      <th scope="col" className="px-3 py-3 text-center font-semibold">Ringan</th>
                      <th scope="col" className="px-3 py-3 text-center font-semibold">Sedang</th>
                      <th scope="col" className="px-3 py-3 text-center font-semibold">Berat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {facilities.map((f, i) => (
                      <tr key={f.name} className={i % 2 ? 'bg-tint/60' : 'bg-white'}>
                        <th scope="row" className="border-b border-line px-4 py-3 text-left font-bold text-navy">{f.name}</th>
                        <td className="border-b border-line px-3 py-3 text-center font-semibold text-navy">{f.total}</td>
                        <td className="border-b border-line px-3 py-3 text-center" style={{ color: f.baik ? CONDITION_COLORS.baik : undefined }}>{f.baik}</td>
                        <td className="border-b border-line px-3 py-3 text-center" style={{ color: f.ringan ? CONDITION_COLORS.ringan : undefined }}>{f.ringan}</td>
                        <td className="border-b border-line px-3 py-3 text-center" style={{ color: f.sedang ? CONDITION_COLORS.sedang : undefined }}>{f.sedang}</td>
                        <td className="border-b border-line px-3 py-3 text-center" style={{ color: f.berat ? CONDITION_COLORS.berat : undefined }}>{f.berat}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {facilities.map((f) => {
                const photos = f.photos || [];
                return (
                  <Card key={f.name} className="flex h-full flex-col overflow-hidden">
                    <div className="relative h-44 overflow-hidden bg-tint">
                      {photos[0] ? (
                        <button type="button" onClick={() => setLightbox(photos[0])} className="block h-full w-full" aria-label={`Perbesar foto ${f.name}`}>
                          <img src={photos[0]} alt={f.name} className="h-full w-full object-cover transition-transform duration-500 hover:scale-105" loading="lazy" />
                        </button>
                      ) : (
                        /* Ilustrasi garis khusus per ruang — indah tanpa foto, tanpa kata placeholder. */
                        <div className="flex h-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-softblue via-white to-tint">
                          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy text-gold shadow-[var(--shadow-card)]">
                            <Icon name={f.icon} className="h-8 w-8" />
                          </span>
                          <svg viewBox="0 0 120 16" className="w-28 text-academic/60" aria-hidden="true">
                            <path d="M2 12 L14 4 L26 12 M34 12 L46 6 L58 12 M66 12 L78 4 L90 12 M98 12 L110 6 L118 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                          </svg>
                        </div>
                      )}
                      {photos.length > 1 && (
                        <span className="absolute bottom-2 right-2 rounded-full bg-navy-deep/80 px-2.5 py-1 text-[11.5px] font-bold text-white">{photos.length} foto</span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-[16.5px] font-bold leading-snug text-navy">{f.name}</h3>
                        <Badge tone="blue" className="shrink-0">{f.total} unit</Badge>
                      </div>
                      <p className="mt-1.5 text-[14px] leading-relaxed text-slate-600">{f.desc}</p>
                      <div className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-3 text-[12.5px] font-semibold">
                        {(['baik', 'ringan', 'sedang', 'berat'] as const).map((k) => (
                          <span key={k} className="inline-flex items-center gap-1 text-muted">
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CONDITION_COLORS[k] }} />
                            {CONDITION_LABELS[k].replace('Rusak ', '')} {f[k]}
                          </span>
                        ))}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            {lightbox && (
              <div role="dialog" aria-modal="true" aria-label="Pratinjau foto" className="fixed inset-0 z-[90] flex items-center justify-center bg-navy-deep/80 p-4" onClick={() => setLightbox(null)}>
                <img src={lightbox} alt="Pratinjau foto sarana" className="max-h-[88vh] max-w-full rounded-2xl object-contain shadow-2xl" />
                <button type="button" onClick={() => setLightbox(null)} aria-label="Tutup pratinjau" className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-navy">
                  <Icon name="x" className="h-5 w-5" />
                </button>
              </div>
            )}
          </section>
        )}

        {/* ========================= TRANSPARANSI ========================== */}
        {tab === 'transparansi' && (
          <section className="space-y-8" data-reveal>
            <Card className="p-6 sm:p-8">
              <SectionHeading
                eyebrow="Indikator Kualitas Dapodik"
                title="Kelengkapan, Validitas, dan Kemutakhiran Data"
                description={`Skor kualitas keseluruhan data sekolah pada Dapodik: ${String(INDICATOR_TOTAL).replace('.', ',')}%.`}
              />
              <div className="mt-6 grid grid-cols-3 gap-4">
                {INDICATOR_COLUMNS.map((c) => (
                  <div key={c.key} className="rounded-2xl bg-tint p-4 text-center sm:p-5">
                    <p className="font-display text-[26px] font-bold leading-none text-navy sm:text-[32px]">{String(c.avg).replace('.', ',')}%</p>
                    <p className="mt-1 text-[12.5px] font-semibold text-muted">{c.label}</p>
                  </div>
                ))}
              </div>
            </Card>

            <div className="overflow-hidden rounded-[2rem] border border-line bg-white shadow-[var(--shadow-card)]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-[14.5px]">
                  <caption className="sr-only">Indikator kualitas data Dapodik per entitas</caption>
                  <thead>
                    <tr className="bg-navy text-left text-white">
                      <th scope="col" className="px-4 py-3 font-semibold">Entitas</th>
                      <th scope="col" className="px-3 py-3 text-center font-semibold">Kelengkapan</th>
                      <th scope="col" className="px-3 py-3 text-center font-semibold">Validitas</th>
                      <th scope="col" className="px-3 py-3 text-center font-semibold">Mutakhir</th>
                    </tr>
                  </thead>
                  <tbody>
                    {indicators.map((r, i) => (
                      <tr key={r.name} className={i % 2 ? 'bg-tint/60' : 'bg-white'}>
                        <th scope="row" className="border-b border-line px-4 py-3 text-left font-bold text-navy">{r.name}</th>
                        {(['kelengkapan', 'validitas', 'mutakhir'] as const).map((k) => (
                          <td key={k} className="border-b border-line px-3 py-3 align-middle">
                            <div className="flex items-center gap-2">
                              <div className="w-20 sm:w-28"><Bar pct={r[k]} color={k === 'mutakhir' ? CONDITION_COLORS.sedang : '#24558A'} /></div>
                              <span className="w-14 text-center font-semibold text-navy">{String(r[k]).replace('.', ',')}%</span>
                            </div>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <Card className="border-gold/40 bg-gold/10 p-6 text-[14.5px] leading-relaxed text-[#6b5318] sm:p-8">
              <p className="font-bold">Tentang indikator ini</p>
              <p className="mt-2">
                Indikator menunjukkan seberapa lengkap, valid, dan mutakhir data sekolah pada Dapodik. Angka mutakhir yang rendah
                berarti sebagian data belum diperbarui pada semester berjalan — sekolah terus memperbaikinya melalui operator Dapodik.
                Data pribadi peserta didik tidak ditampilkan di halaman publik.
              </p>
              <p className="mt-3">
                Sumber: <a href={DAPODIK_META.url} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2">laman Dapodik Kemendikdasmen</a>, Semester {DAPODIK_META.semester}, diperbarui {DAPODIK_META.updated}.
                Pembaruan angka peserta didik dan PTK berjalan berkala melalui jembatan sinkronisasi dari komputer sekolah.
              </p>
            </Card>
          </section>
        )}
      </div>
    </>
  );
}
