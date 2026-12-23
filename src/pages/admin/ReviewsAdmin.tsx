import { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../../components/Icon';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingBlock,
  Notice,
  StatCard,
  Tabs,
  cn,
  useToast,
} from '../../components/ui';
import { get, post } from '../../lib/api';
import { timeAgo } from '../../lib/format';

/* ---------------------------------- Tipe ---------------------------------- */
type ReviewStatus = 'pending' | 'published' | 'rejected';
type ReviewTab = ReviewStatus | 'all';
type AdminRow = Record<string, unknown>;
type AdminList<T> = { data: T[]; total: number; page: number; pages: number };

type SiteReview = {
  id: number;
  name: string;
  role_label: string | null;
  rating: number;
  comment: string;
  status: ReviewStatus;
  device_hash: string | null;
  created_at: string | null;
  updated_at: string | null;
};

/* -------------------------------- Konstanta -------------------------------- */
const MAX_PAGES = 3;

const STATUS_TONE: Record<ReviewStatus, 'gold' | 'navy' | 'red'> = {
  pending: 'gold',
  published: 'navy',
  rejected: 'red',
};
const STATUS_LABEL: Record<ReviewStatus, string> = {
  pending: 'Menunggu',
  published: 'Tampil',
  rejected: 'Ditolak',
};

/* ------------------------------- Konversi data ------------------------------ */
function asNullableText(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v : null;
}

function asStatus(v: unknown): ReviewStatus {
  return v === 'published' || v === 'rejected' ? v : 'pending';
}

function toReview(row: AdminRow): SiteReview {
  const rating = Number(row.rating);
  return {
    id: Number(row.id) || 0,
    name: asNullableText(row.name) ?? 'Tanpa nama',
    role_label: asNullableText(row.role_label),
    rating: Number.isFinite(rating) ? Math.min(5, Math.max(1, Math.round(rating))) : 0,
    comment: typeof row.comment === 'string' ? row.comment : '',
    status: asStatus(row.status),
    device_hash: asNullableText(row.device_hash),
    created_at: asNullableText(row.created_at),
    updated_at: asNullableText(row.updated_at),
  };
}

/* --------------------------------- Sub UI ---------------------------------- */
function Stars({ value }: { value: number }) {
  const filled = Math.min(5, Math.max(0, Math.round(value)));
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Penilaian ${filled} dari 5 bintang`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon
          key={i}
          name="star"
          className={cn('h-4 w-4', i <= filled ? 'fill-current text-gold' : 'text-slate-300')}
        />
      ))}
    </span>
  );
}

/* --------------------------------- Halaman --------------------------------- */
export default function ReviewsAdmin() {
  const toast = useToast();
  const [rows, setRows] = useState<SiteReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<ReviewTab>('pending');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SiteReview | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      const first = await get<AdminList<AdminRow>>('/api/admin?resource=site_reviews&page=1&limit=100');
      setError(null);
      const pages = Math.min(Number.isFinite(first.pages) ? first.pages : 1, MAX_PAGES);
      const all: AdminRow[] = Array.isArray(first.data) ? [...first.data] : [];
      for (let p = 2; p <= pages; p++) {
        const next = await get<AdminList<AdminRow>>(`/api/admin?resource=site_reviews&page=${p}&limit=100`);
        if (Array.isArray(next.data)) all.push(...next.data);
      }
      setRows(all.map(toReview));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat data ulasan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') void load();
    };
    const initial = window.setTimeout(refresh, 0);
    const timer = window.setInterval(refresh, 20000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [load]);

  const stats = useMemo(() => {
    const pending = rows.filter((r) => r.status === 'pending').length;
    const publishedRows = rows.filter((r) => r.status === 'published');
    const rejected = rows.filter((r) => r.status === 'rejected').length;
    const rated = publishedRows.filter((r) => r.rating >= 1);
    const avg = rated.length > 0 ? rated.reduce((s, r) => s + r.rating, 0) / rated.length : null;
    return { pending, published: publishedRows.length, rejected, avg, ratedCount: rated.length };
  }, [rows]);

  const filtered = useMemo(() => (tab === 'all' ? rows : rows.filter((r) => r.status === tab)), [rows, tab]);

  const tabs: { key: string; label: string; count: number }[] = [
    { key: 'pending', label: 'Menunggu', count: stats.pending },
    { key: 'published', label: 'Tampil', count: stats.published },
    { key: 'rejected', label: 'Ditolak', count: stats.rejected },
    { key: 'all', label: 'Semua', count: rows.length },
  ];

  const changeStatus = async (row: SiteReview, status: ReviewStatus) => {
    setBusyId(row.id);
    try {
      await post('/api/admin?resource=site_reviews', { action: 'update', id: row.id, status });
      toast.success(status === 'published' ? 'Ulasan berhasil diterbitkan.' : 'Ulasan ditandai ditolak.');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal memperbarui status ulasan.');
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await post('/api/admin?resource=site_reviews', { action: 'delete', ids: [deleteTarget.id] });
      toast.success('Ulasan berhasil dihapus.');
      setDeleteTarget(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal menghapus ulasan.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-enter space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy">Ulasan &amp; Bintang</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Moderasi ulasan dan penilaian bintang yang dikirim pengunjung melalui halaman ulasan. Ulasan berstatus
            menunggu baru akan tampil di situs publik setelah diterbitkan.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()}>
          <Icon name="refresh" className="h-4 w-4" /> Muat ulang
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Menunggu" value={stats.pending} icon="inbox" tone="gold" hint="Perlu moderasi" />
        <StatCard label="Tampil" value={stats.published} icon="check" tone="navy" hint="Tayang di halaman ulasan" />
        <StatCard label="Ditolak" value={stats.rejected} icon="x" tone="blue" hint="Tidak ditayangkan" />
        <StatCard
          label="Rata-rata"
          value={stats.avg === null ? '—' : stats.avg.toFixed(1)}
          icon="star"
          tone="gold"
          hint={stats.ratedCount > 0 ? `Dari ${stats.ratedCount} ulasan tampil` : 'Belum ada ulasan tampil'}
        />
      </div>

      <Tabs tabs={tabs} active={tab} onChange={(k) => setTab(k as ReviewTab)} />

      {!loading && error && rows.length > 0 && (
        <Notice tone="warning">Pembaruan otomatis gagal: {error}. Data yang ditampilkan mungkin tidak terbaru.</Notice>
      )}

      {loading ? (
        <LoadingBlock label="Memuat ulasan…" />
      ) : error && rows.length === 0 ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="inbox"
          title="Belum ada ulasan pada status ini"
          description="Ulasan yang dikirim pengunjung melalui halaman ulasan akan muncul di sini untuk dimoderasi."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <Card key={r.id} className="flex flex-col gap-4 p-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-bold text-navy">{r.name}</span>
                  {r.role_label && <Badge tone="blue">{r.role_label}</Badge>}
                  <Stars value={r.rating} />
                  <span className="text-[12px] text-muted">{timeAgo(r.created_at)}</span>
                </div>
                {r.comment && (
                  <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-slate-700">{r.comment}</p>
                )}
              </div>
              <div className="flex shrink-0 flex-col gap-3 lg:items-end">
                <Badge tone={STATUS_TONE[r.status]} dot>
                  {STATUS_LABEL[r.status]}
                </Badge>
                <div className="flex flex-wrap gap-2">
                  {r.status !== 'published' && (
                    <Button
                      size="sm"
                      loading={busyId === r.id}
                      disabled={busyId !== null && busyId !== r.id}
                      onClick={() => void changeStatus(r, 'published')}
                    >
                      <Icon name="check" className="h-4 w-4" /> Terbitkan
                    </Button>
                  )}
                  {r.status !== 'rejected' && (
                    <Button
                      size="sm"
                      variant="outline"
                      loading={busyId === r.id}
                      disabled={busyId !== null && busyId !== r.id}
                      onClick={() => void changeStatus(r, 'rejected')}
                    >
                      <Icon name="x" className="h-4 w-4" /> Tolak
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-danger"
                    disabled={busyId !== null}
                    onClick={() => setDeleteTarget(r)}
                  >
                    <Icon name="trash" className="h-4 w-4" /> Hapus
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus Ulasan"
        message={
          deleteTarget
            ? `Hapus ulasan dari ${deleteTarget.name}? Tindakan ini bersifat permanen dan tidak dapat dibatalkan.`
            : ''
        }
        confirmLabel="Hapus"
        loading={deleting}
        onConfirm={() => void confirmDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
