import { useCallback, useEffect, useState } from 'react';
import { get, post } from '../lib/api';
import { getDeviceId } from '../lib/device';
import { Button, Card, Badge, LinkButton, useToast, cn } from './ui';
import Icon from './Icon';
import { fmtDateShort, stripHtml } from '../lib/format';
import { useSite } from '../contexts/SiteContext';

/* ==========================================================================
   Widget interaktif real-time (Rilis 5.0, Prompt Induk §5 & §7):
   - PollWidget     : jajak pendapat beranda (satu suara per perangkat)
   - ReviewsTeaser  : testimoni dari ulasan nyata + rata-rata bintang
   - NewsComments   : komentar berita (moderasi, filter kata kasar di server)
   - MadingReactions: reaksi karya mading (toggle per perangkat)
   Semua memakai polling 20 detik sebagai cadangan + data dari API server.
   ========================================================================== */

const POLL_MS = 20000;

type PollData = {
  active: null | { poll: { id: number; question: string; description?: string | null; status: string; end_date?: string | null }; options: { id: number; label: string; votes: number; percent: number }[]; total: number; hasVoted: boolean };
  closed?: { id: number; question: string; updated_at?: string }[];
};

export function PollWidget() {
  const toast = useToast();
  const [data, setData] = useState<PollData | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);

  const load = useCallback(async () => {
    if (document.visibilityState !== 'visible') return;
    try {
      const res = await get<PollData>(`/api/polls?device_hash=${encodeURIComponent(getDeviceId())}`);
      setData(res);
      setErr(false);
    } catch {
      setErr(true);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 0);
    const iv = setInterval(load, POLL_MS);
    return () => { clearTimeout(t); clearInterval(iv); };
  }, [load]);

  const vote = async (optionId: number) => {
    if (!data?.active || busy) return;
    setBusy(true);
    try {
      const res = await post<PollData & { message?: string; already?: boolean }>('/api/polls', {
        action: 'vote', poll_id: data.active.poll.id, option_id: optionId, device_hash: getDeviceId(),
      });
      setData({ active: res.active, closed: res.closed });
      if (res.already) toast.info('Anda sudah memberi suara pada jajak pendapat ini.');
      else toast.success('Terima kasih, suara Anda tercatat!');
    } catch (e: unknown) {
      toast.error((e as Error)?.message || 'Gagal mengirim suara.');
    } finally {
      setBusy(false);
    }
  };

  if (err && !data) return null;
  if (!data?.active) {
    // Keadaan kosong yang jujur: hanya tampil saat admin belum membuat jajak pendapat.
    return (
      <section id="jajak-pendapat" className="container-school py-10 sm:py-14" aria-label="Jajak pendapat">
        <Card className="flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-academic">Jajak Pendapat</p>
            <p className="mt-1 text-[15px] text-muted">Belum ada jajak pendapat aktif saat ini. Suara pendapat warga sekolah akan dibuka lewat menu ini.</p>
          </div>
          <Badge tone="blue">Satu suara per perangkat</Badge>
        </Card>
      </section>
    );
  }
  const a = data.active;
  return (
    <section id="jajak-pendapat" className="container-school py-10 sm:py-14" aria-label="Jajak pendapat">
      <Card className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-academic">Jajak Pendapat</p>
          <Badge tone={a.hasVoted ? 'navy' : 'gold'}>{a.hasVoted ? 'Anda sudah memberi suara' : 'Satu suara per perangkat'}</Badge>
        </div>
        <h3 className="mt-2 font-display text-xl font-bold text-navy sm:text-2xl">{a.poll.question}</h3>
        {a.poll.description && <p className="mt-1.5 text-[14px] text-muted">{stripHtml(a.poll.description, 200)}</p>}
        <div className="mt-4 space-y-2.5" role="group" aria-label="Pilihan jajak pendapat">
          {a.options.map((o) => {
            const pct = a.hasVoted || a.total > 0 ? o.percent : 0;
            return (
              <button
                key={o.id}
                type="button"
                disabled={busy || a.hasVoted}
                onClick={() => vote(o.id)}
                aria-label={`Pilih: ${o.label}${a.hasVoted ? ` — ${o.percent}%` : ''}`}
                className={cn(
                  'group relative flex min-h-12 w-full items-center justify-between gap-3 overflow-hidden rounded-2xl border px-4 py-3 text-left transition-all',
                  a.hasVoted ? 'cursor-default border-line bg-mist' : 'border-line bg-white hover:border-academic/40 hover:bg-softblue',
                  busy && 'opacity-60'
                )}
              >
                {a.hasVoted && (
                  <span className="absolute inset-y-0 left-0 bg-academic/10 transition-all" style={{ width: `${pct}%` }} aria-hidden="true" />
                )}
                <span className="relative z-10 flex items-center gap-2 text-[15px] font-semibold text-navy">
                  {a.hasVoted && o.percent >= 100 ? <Icon name="check" className="h-4 w-4 text-success" /> : null}
                  {o.label}
                </span>
                <span className="relative z-10 text-[13px] font-bold text-muted">
                  {a.hasVoted || a.total > 0 ? `${pct}% · ${o.votes} suara` : 'Pilih'}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-[12.5px] text-muted">
          Total {a.total} suara{a.poll.end_date ? ` · ditutup ${fmtDateShort(a.poll.end_date)}` : ''} · hasil tampil langsung setelah memilih.
        </p>
      </Card>
    </section>
  );
}

type ReviewsData = { data: { id: number; name: string; role_label: string | null; rating: number; comment: string; created_at: string }[]; stats: { count: number; average: number; buckets: { n: number; count: number }[] } };

export function ReviewsTeaser() {
  const [data, setData] = useState<ReviewsData | null>(null);
  const load = useCallback(async () => {
    if (document.visibilityState !== 'visible') return;
    try {
      setData(await get<ReviewsData>('/api/reviews?limit=6'));
    } catch {
      /* diam: bagian ini opsional */
    }
  }, []);
  useEffect(() => {
    const t = setTimeout(load, 0);
    const iv = setInterval(load, POLL_MS);
    return () => { clearTimeout(t); clearInterval(iv); };
  }, [load]);

  const stars = (n: number, cls = 'h-4 w-4') => (
    <span className="inline-flex items-center gap-0.5" aria-label={`${n} dari 5 bintang`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon key={i} name="star" className={cn(cls, i <= n ? 'fill-current text-gold' : 'text-line')} />
      ))}
    </span>
  );

  return (
    <section className="bg-softblue/60 py-12 sm:py-16" aria-label="Ulasan pengunjung">
      <div className="container-school">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-academic">Kata Mereka</p>
            <h2 className="mt-1 text-balance font-display text-2xl font-bold text-navy sm:text-[1.9rem]">Penilaian Warga Sekolah & Pengunjung</h2>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">Ulasan nyata dari orang tua, murid, dan alumni — satu ulasan per perangkat, diterbitkan setelah dimoderasi.</p>
          </div>
          {data && data.stats.count > 0 && (
            <div className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3">
              <span className="font-display text-3xl font-bold text-navy">{data.stats.average.toFixed(1)}</span>
              <div>
                {stars(Math.round(data.stats.average))}
                <p className="mt-0.5 text-[12px] font-semibold text-muted">{data.stats.count} ulasan tampil</p>
              </div>
            </div>
          )}
        </div>

        {!data ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <div key={i} className="skeleton h-40 rounded-3xl" />)}
          </div>
        ) : data.data.length === 0 ? (
          <Card className="mt-8 flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[15px] text-muted">Belum ada ulasan yang tampil. Penilaian Anda membantu sekolah tumbuh lebih baik.</p>
            <LinkButton to="/ulasan" variant="gold">Tulis Ulasan <Icon name="arrow-right" className="h-4 w-4" /></LinkButton>
          </Card>
        ) : (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.data.slice(0, 6).map((r) => (
                <Card key={r.id} className="flex h-full flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    {stars(r.rating)}
                    <span className="text-[12px] font-medium text-muted">{fmtDateShort(r.created_at)}</span>
                  </div>
                  <p className="mt-3 flex-1 text-[15px] leading-relaxed text-slate-600">“{stripHtml(r.comment, 220)}”</p>
                  <div className="mt-4 flex items-center gap-2 border-t border-line pt-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-academic/10 text-[13px] font-bold text-navy">{(r.name || '?').slice(0, 1).toUpperCase()}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] font-semibold text-navy">{r.name}</span>
                      {r.role_label && <span className="block truncate text-[12px] text-muted">{r.role_label}</span>}
                    </span>
                  </div>
                </Card>
              ))}
            </div>
            <div className="mt-6 flex justify-center">
              <LinkButton to="/ulasan" variant="primary">Lihat semua ulasan & tulis milik Anda <Icon name="arrow-right" className="h-4 w-4" /></LinkButton>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

type CommentsData = { data: { id: number; author_name: string; body: string; created_at: string }[]; total: number };

export function NewsComments({ newsId }: { newsId: number }) {
  const toast = useToast();
  const [data, setData] = useState<CommentsData | null>(null);
  const [name, setName] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const load = useCallback(async () => {
    if (document.visibilityState !== 'visible') return;
    try {
      setData(await get<CommentsData>(`/api/comments?news_id=${newsId}`));
    } catch {
      /* komentar opsional */
    }
  }, [newsId]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    const iv = setInterval(load, POLL_MS);
    return () => { clearTimeout(t); clearInterval(iv); };
  }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const res = await post<{ message?: string }>('/api/comments', { news_id: newsId, author_name: name, body, device_hash: getDeviceId() });
      toast.success(res.message || 'Komentar terkirim dan menunggu moderasi.');
      setBody('');
      setSent(true);
      void load();
    } catch (e: unknown) {
      toast.error((e as Error)?.message || 'Gagal mengirim komentar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-10" aria-label="Komentar pembaca">
      <h2 className="font-display text-xl font-bold text-navy">Komentar ({data?.total ?? 0})</h2>
      <p className="mt-1 text-[13px] text-muted">Komentar tampil setelah dimoderasi. Kata kasar otomatis ditandai.</p>

      {!sent && (
        <form onSubmit={submit} className="mt-4 rounded-3xl border border-line bg-white p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-[220px_1fr]">
            <label className="block">
              <span className="text-[13px] font-semibold text-navy">Nama</span>
              <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60}
                className="mt-1 min-h-11 w-full rounded-xl border border-line bg-white px-3 text-[15px] text-ink outline-none focus:border-academic"
                placeholder="Nama Anda" aria-label="Nama Anda" />
            </label>
            <label className="block">
              <span className="text-[13px] font-semibold text-navy">Komentar</span>
              <textarea value={body} onChange={(e) => setBody(e.target.value)} required minLength={2} maxLength={1200} rows={3}
                className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-[15px] text-ink outline-none focus:border-academic"
                placeholder="Tulis komentar yang santun…" aria-label="Komentar" />
            </label>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-[12px] text-muted">{body.length}/1200 karakter</span>
            <Button type="submit" variant="primary" size="sm" loading={busy}>Kirim komentar</Button>
          </div>
        </form>
      )}
      {sent && (
        <p className="mt-4 rounded-2xl border border-success/30 bg-success/10 px-4 py-3 text-[14px] font-semibold text-success" role="status">
          Komentar Anda terkirim. Terima kasih! Tampil setelah dimoderasi.
        </p>
      )}

      <div className="mt-6 space-y-3">
        {!data ? (
          <div className="skeleton h-20 rounded-2xl" />
        ) : data.data.length === 0 ? (
          <p className="text-[14px] text-muted">Belum ada komentar yang tampil pada berita ini.</p>
        ) : (
          data.data.map((c) => (
            <Card key={c.id} className="p-4">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-softblue text-[13px] font-bold text-navy">{(c.author_name || '?').slice(0, 1).toUpperCase()}</span>
                <div className="min-w-0">
                  <span className="block truncate text-[14px] font-semibold text-navy">{c.author_name}</span>
                  <span className="block text-[12px] text-muted">{fmtDateShort(c.created_at)}</span>
                </div>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-slate-600">{c.body}</p>
            </Card>
          ))
        )}
      </div>
    </section>
  );
}

const KINDS = [
  { key: 'like', label: 'Suka', icon: 'heart' },
  { key: 'clap', label: 'Apresiasi', icon: 'handshake' },
  { key: 'wow', label: 'Keren', icon: 'star' },
  { key: 'inspired', label: 'Menginspirasi', icon: 'sparkles' },
] as const;

export function MadingReactions({ workId }: { workId: number }) {
  const toast = useToast();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [active, setActive] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    if (document.visibilityState !== 'visible') return;
    try {
      const res = await get<{ counts: Record<string, number>; active: Record<string, boolean> }>(`/api/reactions?work_id=${workId}&device_hash=${encodeURIComponent(getDeviceId())}`);
      setCounts(res.counts || {});
      setActive(res.active || {});
    } catch {
      /* opsional */
    }
  }, [workId]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  const toggle = async (kind: string) => {
    try {
      const res = await post<{ counts: Record<string, number>; active: Record<string, boolean> }>('/api/reactions', { work_id: workId, kind, device_hash: getDeviceId() });
      setCounts(res.counts || {});
      setActive(res.active || {});
    } catch (e: unknown) {
      toast.error((e as Error)?.message || 'Gagal mengirim reaksi.');
    }
  };

  return (
    <div className="mt-6 flex flex-wrap items-center gap-2" aria-label="Reaksi karya">
      {KINDS.map((k) => (
        <button
          key={k.key}
          type="button"
          onClick={() => toggle(k.key)}
          aria-pressed={!!active[k.key]}
          className={cn(
            'inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-all active:scale-95',
            active[k.key] ? 'border-academic bg-academic text-white' : 'border-line bg-white text-navy hover:bg-softblue'
          )}
        >
          <Icon name={k.icon} className={cn('h-4 w-4', active[k.key] && 'fill-current')} />
          {k.label}
          <span className="font-bold">{counts[k.key] || 0}</span>
        </button>
      ))}
    </div>
  );
}

/** Hitung mundur SPMB — tampil hanya bila tanggal resmi diisi di Pengaturan Situs
 *  (site_settings.spmb_countdown_target, format YYYY-MM-DD). Tanpa data resmi,
 *  seksi ini tidak tampil sama sekali — tidak ada angka karangan. */
export function SpmbCountdown() {
  const { settings } = useSite();
  const target = (settings.spmb_countdown_target || '').trim();
  const label = (settings.spmb_countdown_label || 'Pendaftaran SPMB / PPDB dibuka dalam').trim();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!target) return;
    const t = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(t);
  }, [target]);

  if (!target || !/^\d{4}-\d{2}-\d{2}/.test(target)) return null;
  const end = new Date(`${target.slice(0, 10)}T09:00:00+08:00`).getTime();
  if (!Number.isFinite(end) || end <= now) return null;
  const sisa = Math.floor((end - now) / 1000);
  const parts: [number, string][] = [
    [Math.floor(sisa / 86400), 'Hari'],
    [Math.floor((sisa % 86400) / 3600), 'Jam'],
    [Math.floor((sisa % 3600) / 60), 'Menit'],
  ];
  return (
    <section className="container-school pb-2 pt-6 sm:pt-8" aria-label="Hitung mundur SPMB">
      <Card className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div className="min-w-0">
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-academic">SPMB / PPDB</p>
          <p className="mt-1 text-[15px] font-semibold text-navy">{label}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="timer" aria-live="polite">
          {parts.map(([v, u]) => (
            <span key={u} className="flex min-w-[74px] flex-col items-center rounded-2xl border border-line bg-softblue px-3 py-2">
              <span className="font-display text-2xl font-bold leading-none text-navy">{String(v).padStart(2, '0')}</span>
              <span className="mt-1 text-[12px] font-semibold text-muted">{u}</span>
            </span>
          ))}
          <LinkButton to="/spmb" variant="gold">Daftar sekarang <Icon name="arrow-right" className="h-4 w-4" /></LinkButton>
        </div>
      </Card>
    </section>
  );
}
