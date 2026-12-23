/**
 * CalendarPage — halaman publik /kalender.
 * Kalender kegiatan bulanan interaktif (tanpa library) berbasis zona WITA
 * (Asia/Makassar), filter kategori, daftar agenda bulan terpilih, dan unduh
 * berkas .ics yang dibuat di sisi klien.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Seo from '../../components/Seo';
import Icon from '../../components/Icon';
import { Badge, Button, Card, EmptyState, ErrorState, LoadingBlock, Notice, PageHero, SectionHeading, cn, useToast } from '../../components/ui';
import { get } from '../../lib/api';
import { fmtDate, stripHtml } from '../../lib/format';

type Agenda = { id: number; title: string; slug: string; description?: string; category?: string; start_at: string; end_at?: string | null; location?: string | null; poster_url?: string | null };
type AgendasResponse = { data: Agenda[]; count: number; page: number; pages: number };

const TZ = 'Asia/Makassar';
const DAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const DOT_COLORS = ['bg-academic', 'bg-gold', 'bg-success', 'bg-rose', 'bg-sky'];

/** Warna titik agenda: hash sederhana nama kategori ke salah satu warna dot. */
function catColor(cat?: string | null): string {
  const s = String(cat || '');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997;
  return DOT_COLORS[h % DOT_COLORS.length];
}

/** Kunci tanggal YYYY-MM-DD menurut kalender WITA. */
function witaKey(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
}

/** Tanggal "hari ini" versi WITA, di-tengah-hari agar aman lintas zona waktu. */
function witaToday(): Date {
  const [y, m, d] = witaKey(new Date().toISOString()).split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

/** Format waktu WITA (id-ID, contoh 08.00). */
function witaTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: TZ }).format(d);
}

/** Format tanggal pendek untuk kotak tanggal (hari + bulan singkat, WITA). */
function witaDateBox(iso: string): { day: string; mon: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { day: '—', mon: '' };
  const parts = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: TZ }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '';
  return { day: get('day'), mon: get('month') };
}

/** Escape koma, titik koma, backslash, dan baris baru untuk nilai teks ICS. */
function icsEscape(v: string): string {
  return String(v || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Stempel ICS "floating local" YYYYMMDDTHHMMSS dari string ISO apa adanya (tanpa Z). */
function icsStamp(iso: string): string {
  return String(iso || '').replace(/\.\d{3}/, '').replace(/Z$/, '').replace(/[-:]/g, '');
}

/** Stempel ICS dari objek Date, diformat menurut zona WITA. */
function icsStampFrom(d: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '00';
  return `${get('year')}${get('month')}${get('day')}T${get('hour')}${get('minute')}${get('second')}`;
}

export default function CalendarPage() {
  const toast = useToast();
  const [agendas, setAgendas] = useState<Agenda[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadedRef = useRef(false);

  const [month, setMonth] = useState<Date>(() => {
    const t = witaToday();
    return new Date(t.getFullYear(), t.getMonth(), 1, 12, 0, 0, 0);
  });
  const [cat, setCat] = useState('');

  const load = useCallback(async () => {
    if (document.visibilityState !== 'visible') return;
    try {
      const res = await get<AgendasResponse>('/api/content?resource=agendas&page=1&limit=48');
      loadedRef.current = true;
      setAgendas(res?.data || []);
      setError(null);
    } catch (e: unknown) {
      if (!loadedRef.current) setError((e as Error)?.message || 'Gagal memuat kalender kegiatan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    agendas.forEach((a) => {
      if (a.category) set.add(a.category);
    });
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [agendas]);

  const visible = useMemo(() => (cat ? agendas.filter((a) => a.category === cat) : agendas), [agendas, cat]);

  const year = month.getFullYear();
  const monthIdx = month.getMonth();
  const monthPrefix = `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: TZ }).format(month);
  const todayKey = witaKey(new Date().toISOString());

  const byDay = useMemo(() => {
    const map = new Map<string, Agenda[]>();
    for (const a of visible) {
      if (!a.start_at || Number.isNaN(new Date(a.start_at).getTime())) continue;
      const k = witaKey(a.start_at);
      const list = map.get(k);
      if (list) list.push(a);
      else map.set(k, [a]);
    }
    return map;
  }, [visible]);

  const monthAgendas = useMemo(
    () =>
      visible
        .filter((a) => a.start_at && !Number.isNaN(new Date(a.start_at).getTime()) && witaKey(a.start_at).startsWith(monthPrefix))
        .sort((a, b) => a.start_at.localeCompare(b.start_at)),
    [visible, monthPrefix]
  );

  const shiftMonth = (delta: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1, 12, 0, 0, 0));
  const goToday = () => {
    const t = witaToday();
    setMonth(new Date(t.getFullYear(), t.getMonth(), 1, 12, 0, 0, 0));
  };

  const downloadIcs = () => {
    if (!monthAgendas.length) return;
    const lines: string[] = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SMPN1 Amlapura//ID', 'X-WR-CALNAME:Kalender Kegiatan SMP Negeri 1 Amlapura'];
    for (const a of monthAgendas) {
      const startD = new Date(a.start_at);
      if (Number.isNaN(startD.getTime())) continue;
      const endIso = a.end_at && !Number.isNaN(new Date(a.end_at).getTime()) ? a.end_at : null;
      const endStamp = endIso ? icsStamp(endIso) : icsStampFrom(new Date(startD.getTime() + 2 * 3600000));
      lines.push(
        'BEGIN:VEVENT',
        `UID:${a.id}@smpn1amlapura`,
        `DTSTAMP:${icsStampFrom(new Date())}`,
        `DTSTART:${icsStamp(a.start_at)}`,
        `DTEND:${endStamp}`,
        `SUMMARY:${icsEscape(a.title)}`,
        `LOCATION:${icsEscape(a.location || '')}`,
        `DESCRIPTION:${icsEscape(stripHtml(a.description, 200))}`,
        'END:VEVENT'
      );
    }
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kalender-smpn1-amlapura.ics';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Berkas kalender (.ics) berhasil diunduh.');
  };

  const firstOffset = (new Date(year, monthIdx, 1).getDay() + 6) % 7; // Senin sebagai hari pertama
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();

  return (
    <>
      <Seo title="Kalender Kegiatan — SMP Negeri 1 Amlapura" description="Kalender kegiatan dan agenda SMP Negeri 1 Amlapura: ujian, libur, lomba, dan kegiatan sekolah lainnya. Tersedia unduhan berkas .ics." />
      <div className="page-enter">
        <PageHero
          title="Kalender Kegiatan"
          subtitle="Jadwal kegiatan sekolah dalam satu kalender interaktif. Unduh berkas .ics untuk menambahkan agenda ke aplikasi kalender Anda."
          crumbs={[{ label: 'Beranda', to: '/' }, { label: 'Kalender' }]}
        />

        <section className="container-school py-10 sm:py-14">
          {loading ? (
            <LoadingBlock label="Memuat kalender kegiatan" />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : (
            <>
              {/* Filter kategori */}
              {categories.length > 0 && (
                <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setCat('')}
                    className={cn('shrink-0 rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors', !cat ? 'border-navy bg-navy text-white' : 'border-line bg-white text-slate-600 hover:border-academic/40 hover:text-navy')}
                  >
                    Semua Kategori
                  </button>
                  {categories.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCat(c)}
                      className={cn('inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors', cat === c ? 'border-navy bg-navy text-white' : 'border-line bg-white text-slate-600 hover:border-academic/40 hover:text-navy')}
                    >
                      <span className={cn('h-1.5 w-1.5 rounded-full', cat === c ? 'bg-gold' : catColor(c))} />
                      {c}
                    </button>
                  ))}
                </div>
              )}

              {/* Kalender bulanan */}
              <Card className="overflow-hidden rise">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-6">
                  <div className="flex items-center gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => shiftMonth(-1)} aria-label="Bulan sebelumnya">
                      <Icon name="chevron-left" className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={goToday}>
                      Hari Ini
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => shiftMonth(1)} aria-label="Bulan berikutnya">
                      <Icon name="chevron-right" className="h-4 w-4" />
                    </Button>
                  </div>
                  <h2 className="text-xl font-bold text-navy sm:text-2xl">{monthLabel}</h2>
                </div>
                <div className="grid grid-cols-7 border-b border-line bg-softblue/60 text-center text-[12px] font-bold uppercase tracking-wide text-muted">
                  {DAY_LABELS.map((d) => (
                    <div key={d} className="py-2.5">
                      {d}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7">
                  {Array.from({ length: firstOffset }).map((_, i) => (
                    <div key={`blank-${i}`} className="min-h-16 border-b border-r border-line bg-softblue/40 sm:min-h-24" />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const day = i + 1;
                    const key = `${monthPrefix}-${String(day).padStart(2, '0')}`;
                    const dayAgendas = byDay.get(key) || [];
                    const isToday = key === todayKey;
                    return (
                      <div
                        key={key}
                        className={cn(
                          'min-h-16 border-b border-r border-line p-1.5 sm:min-h-24 sm:p-2',
                          isToday && 'bg-gold/10 ring-2 ring-inset ring-gold'
                        )}
                      >
                        <p className={cn('text-[13px] font-bold', isToday ? 'text-navy' : 'text-ink')}>{day}</p>
                        <div className="mt-1 space-y-1">
                          {dayAgendas.slice(0, 2).map((a) => (
                            <div key={a.id} className="flex items-center gap-1.5 rounded-lg bg-softblue/80 px-1.5 py-1" title={a.title}>
                              <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', catColor(a.category))} />
                              <span className="truncate text-[12px] font-medium text-navy">{a.title}</span>
                            </div>
                          ))}
                          {dayAgendas.length > 2 && <p className="px-1 text-[12px] font-semibold text-muted">+{dayAgendas.length - 2} lainnya</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>

              {/* Daftar agenda bulan terpilih */}
              <div className="mt-10 lg:mt-14">
                <SectionHeading
                  eyebrow={`Bulan ${monthLabel}`}
                  title="Agenda Bulan Ini"
                  description="Daftar kegiatan pada bulan yang sedang dipilih di kalender, diurutkan dari tanggal terdekat."
                  action={
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" onClick={load}>
                        <Icon name="refresh" className="h-4 w-4" /> Muat Ulang
                      </Button>
                      <Button variant="gold" size="sm" onClick={downloadIcs} disabled={!monthAgendas.length}>
                        <Icon name="download" className="h-4 w-4" /> Unduh .ics
                      </Button>
                    </div>
                  }
                />
                {monthAgendas.length === 0 ? (
                  <EmptyState
                    icon="calendar"
                    title="Tidak ada agenda pada bulan ini"
                    description="Pilih bulan lain melalui tombol navigasi kalender, atau muat ulang data untuk memperbarui daftar."
                  />
                ) : (
                  <div className="space-y-4">
                    {monthAgendas.map((a) => {
                      const box = witaDateBox(a.start_at);
                      const start = witaTime(a.start_at);
                      const end = a.end_at ? witaTime(a.end_at) : '';
                      const timeLabel = start && start !== '00.00' ? (end && end !== '00.00' ? `${start}-${end}` : start) : '';
                      return (
                        <Card key={a.id} className="flex flex-col gap-4 p-5 rise sm:flex-row sm:items-start sm:p-6">
                          <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-softblue text-navy">
                            <span className="text-lg font-bold leading-none">{box.day}</span>
                            <span className="mt-0.5 text-[12px] font-semibold uppercase text-academic">{box.mon}</span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-[16px] font-bold leading-snug text-navy">{a.title}</h3>
                              {a.category && (
                                <Badge tone="blue">
                                  <span className={cn('h-1.5 w-1.5 rounded-full', catColor(a.category))} />
                                  {a.category}
                                </Badge>
                              )}
                            </div>
                            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
                              <span className="inline-flex items-center gap-1.5">
                                <Icon name="calendar" className="h-3.5 w-3.5" />
                                {fmtDate(a.start_at)}
                                {timeLabel && ` · ${timeLabel} WITA`}
                              </span>
                              {a.location && (
                                <span className="inline-flex items-center gap-1.5">
                                  <Icon name="map-pin" className="h-3.5 w-3.5" />
                                  {a.location}
                                </span>
                              )}
                            </p>
                            {a.description && <p className="mt-2 text-sm leading-relaxed text-slate-600">{stripHtml(a.description, 160)}</p>}
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>

              <Notice tone="info" className="mt-8 text-[13px]">
                Tombol Unduh .ics membuat berkas kalender dari agenda bulan terpilih yang dapat dibuka di Google Calendar, Outlook, atau aplikasi kalender lain.
              </Notice>
            </>
          )}
        </section>
      </div>
    </>
  );
}
