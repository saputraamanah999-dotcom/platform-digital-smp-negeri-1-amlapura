/**
 * ReviewsPage — halaman publik /ulasan.
 * Ringkasan penilaian sekolah, formulir kirim/ubah ulasan (satu ulasan per
 * perangkat; pengiriman ulang mengedit ulasan lama dan masuk moderasi ulang),
 * serta daftar ulasan yang telah ditampilkan.
 */
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Seo from '../../components/Seo';
import Icon from '../../components/Icon';
import { Avatar, Badge, Button, Card, Checkbox, EmptyState, ErrorState, Field, Input, LoadingBlock, Notice, PageHero, SectionHeading, Select, Textarea, cn, useToast } from '../../components/ui';
import { get, post } from '../../lib/api';
import { deviceParams } from '../../lib/device';
import { fmtDateShort } from '../../lib/format';

type ReviewRow = { id: number; name: string; role_label: string | null; rating: number; comment: string; created_at: string; updated_at: string };
type ReviewStats = { count: number; average: number; buckets: { n: number; count: number }[] };
type ReviewsResponse = { data: ReviewRow[]; stats: ReviewStats };
type ReviewPostResponse = { ok: boolean; edited?: boolean; message: string };

const ROLES = ['Orang Tua', 'Murid', 'Alumni', 'Umum', 'Guru/Staf'];
const REVIEWED_KEY = 'smpn1_reviewed';

function Stars({ value, size = 'h-4 w-4' }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`Nilai ${value} dari 5 bintang`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="star" className={cn(size, n <= value ? 'fill-gold text-gold' : 'text-slate-300')} />
      ))}
    </span>
  );
}

export default function ReviewsPage() {
  const toast = useToast();
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadedRef = useRef(false);

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [reviewed, setReviewed] = useState(() => {
    try {
      return localStorage.getItem(REVIEWED_KEY) === '1';
    } catch {
      return false;
    }
  });

  const load = useCallback(async () => {
    if (document.visibilityState !== 'visible') return;
    try {
      const res = await get<ReviewsResponse>('/api/reviews?limit=24');
      loadedRef.current = true;
      setRows(res?.data || []);
      setStats(res?.stats || null);
      setError(null);
    } catch (e: unknown) {
      if (!loadedRef.current) setError((e as Error)?.message || 'Gagal memuat ulasan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Nama wajib diisi (minimal 2 karakter).');
      return;
    }
    if (rating < 1 || rating > 5) {
      toast.error('Pilih nilai bintang 1 sampai 5.');
      return;
    }
    if (comment.trim().length < 5) {
      toast.error('Ulasan minimal 5 karakter.');
      return;
    }
    if (!consent) {
      toast.error('Centang persetujuan publikasi terlebih dahulu.');
      return;
    }
    setSending(true);
    try {
      const res = await post<ReviewPostResponse>('/api/reviews', {
        name: name.trim(),
        role_label: role || undefined,
        rating,
        comment: comment.trim(),
        ...deviceParams(),
      });
      toast.success(res?.message || 'Terima kasih! Ulasan Anda menunggu moderasi.');
      setName('');
      setRole('');
      setRating(0);
      setHover(0);
      setComment('');
      setConsent(false);
      try {
        localStorage.setItem(REVIEWED_KEY, '1');
      } catch {
        /* penyimpanan lokal tidak tersedia — abaikan */
      }
      setReviewed(true);
      load();
    } catch (e: unknown) {
      toast.error((e as Error)?.message || 'Gagal mengirim ulasan.');
    } finally {
      setSending(false);
    }
  };

  const avgLabel = stats
    ? new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(stats.average)
    : '0,00';

  return (
    <>
      <Seo title="Ulasan & Penilaian Sekolah — SMP Negeri 1 Amlapura" description="Baca ulasan orang tua, murid, dan alumni tentang SMP Negeri 1 Amlapura, atau tulis ulasan Anda sendiri." />
      <div className="page-enter">
        <PageHero
          title="Ulasan & Penilaian Sekolah"
          subtitle="Dengarkan pengalaman orang tua, murid, alumni, dan warga sekolah. Ulasan Anda membantu kami terus memperbaiki layanan pendidikan."
          crumbs={[{ label: 'Beranda', to: '/' }, { label: 'Ulasan' }]}
        />

        <section className="container-school py-10 sm:py-14">
          <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
            {/* Panel ringkasan */}
            <div>
              {stats ? (
                <Card className="p-6 rise">
                  <p className="text-[13px] font-semibold uppercase tracking-wide text-academic">Ringkasan Penilaian</p>
                  <div className="mt-4 flex items-center gap-4">
                    <p className="text-5xl font-bold leading-none text-navy">{avgLabel}</p>
                    <div>
                      <Icon name="star" className="h-7 w-7 fill-gold text-gold" />
                      <p className="mt-1 text-[12px] text-muted">dari skala 5</p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-muted">
                    Berdasarkan <span className="font-bold text-navy">{stats.count}</span> ulasan yang telah ditampilkan.
                  </p>
                  <div className="mt-5 space-y-2.5">
                    {[5, 4, 3, 2, 1].map((n) => {
                      const c = stats.buckets.find((b) => b.n === n)?.count ?? 0;
                      const pct = stats.count > 0 ? Math.round((c / stats.count) * 100) : 0;
                      return (
                        <div key={n} className="flex items-center gap-2.5">
                          <span className="inline-flex w-10 items-center gap-1 text-[12px] font-semibold text-navy">
                            {n} <Icon name="star" className="h-3.5 w-3.5 fill-gold text-gold" />
                          </span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-softblue">
                            <div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="w-8 text-right text-[12px] text-muted">{c}</span>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              ) : loading ? (
                <Card className="p-6">
                  <LoadingBlock label="Memuat ringkasan penilaian" />
                </Card>
              ) : null}
            </div>

            {/* Formulir kirim / ubah ulasan */}
            <Card className="p-6 rise sm:p-8">
              <h2 className="text-lg font-bold text-navy">{reviewed ? 'Perbarui Ulasan Anda' : 'Tulis Ulasan Anda'}</h2>
              <p className="mt-1 text-[13px] text-muted">Ulasan tampil publik setelah melalui moderasi sekolah.</p>
              <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Nama" required>
                    <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama Anda" maxLength={60} />
                  </Field>
                  <Field label="Peran">
                    <Select value={role} onChange={(e) => setRole(e.target.value)}>
                      <option value="">Pilih peran (opsional)</option>
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <div>
                  <span className="mb-1.5 block text-[13px] font-semibold text-navy">
                    Nilai bintang <span className="text-danger">*</span>
                  </span>
                  <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Pilih nilai bintang 1 sampai 5">
                    {[1, 2, 3, 4, 5].map((n) => {
                      const active = n <= (hover || rating);
                      return (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={rating === n}
                          aria-label={`Beri nilai ${n} bintang`}
                          disabled={sending}
                          onClick={() => setRating(n)}
                          onMouseEnter={() => setHover(n)}
                          onMouseLeave={() => setHover(0)}
                          className={cn('rounded-lg p-1 transition-transform duration-150', active ? 'scale-110' : 'opacity-75 hover:opacity-100')}
                        >
                          <Icon name="star" className={cn('h-7 w-7', active ? 'fill-gold text-gold' : 'text-slate-300')} />
                        </button>
                      );
                    })}
                    <span className="ml-2 text-[13px] font-semibold text-muted">
                      {rating > 0 ? `${rating} dari 5` : 'Belum dinilai'}
                    </span>
                  </div>
                </div>

                <Field label="Ulasan" required>
                  <Textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Tuliskan pengalaman dan masukan Anda tentang sekolah"
                    maxLength={1000}
                    rows={4}
                  />
                  <span className="mt-1 block text-right text-[12px] text-muted">
                    {comment.length}/1000 karakter — minimal 5 karakter.
                  </span>
                </Field>

                <Checkbox checked={consent} onChange={setConsent} label="Saya setuju ulasan ditampilkan setelah dimoderasi." />

                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" variant={reviewed ? 'gold' : 'primary'} loading={sending}>
                    <Icon name="check" className="h-4 w-4" />
                    {reviewed ? 'Perbarui Ulasan Saya' : 'Kirim Ulasan'}
                  </Button>
                </div>

                <Notice tone="info" className="text-[13px]">
                  Satu ulasan per perangkat — kirim lagi untuk memperbarui ulasan Anda (masuk moderasi ulang).
                </Notice>
              </form>
            </Card>
          </div>

          {/* Daftar ulasan */}
          <div className="mt-10 lg:mt-14">
            <SectionHeading
              eyebrow="Suara Warga Sekolah"
              title="Ulasan yang Tampil"
              description="Kumpulan ulasan dari orang tua, murid, alumni, dan pengunjung yang telah lolos moderasi."
            />
            {loading ? (
              <LoadingBlock label="Memuat ulasan" />
            ) : error ? (
              <ErrorState message={error} onRetry={load} />
            ) : rows.length === 0 ? (
              <EmptyState
                icon="star"
                title="Belum ada ulasan yang tampil."
                description="Jadilah yang pertama! Tulis ulasan Anda melalui formulir di atas."
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {rows.map((r) => (
                  <Card key={r.id} className="flex flex-col p-5 rise">
                    <div className="flex items-center gap-3">
                      <Avatar name={r.name} size="md" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-bold text-navy">{r.name}</p>
                        <p className="text-[12px] text-muted">{fmtDateShort(r.created_at)}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Stars value={r.rating} />
                      {r.role_label && <Badge tone="navy">{r.role_label}</Badge>}
                    </div>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-ink/90">{r.comment}</p>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
