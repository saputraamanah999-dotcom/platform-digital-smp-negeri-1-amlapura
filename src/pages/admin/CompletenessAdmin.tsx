import { useCallback, useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import { Button, Card, EmptyState, ErrorState, LoadingBlock, Notice, cn } from '../../components/ui';
import { get } from '../../lib/api';
import { timeAgo } from '../../lib/format';

/* ---------------------------------- Tipe ---------------------------------- */
type CompletenessItem = { label: string; count: number; href: string; min: number; ok: boolean };

/* ------------------------------- Konversi data ------------------------------ */
function toItem(row: unknown): CompletenessItem | null {
  if (typeof row !== 'object' || row === null) return null;
  const r = row as Record<string, unknown>;
  const label = typeof r.label === 'string' ? r.label : '';
  const href = typeof r.href === 'string' ? r.href : '';
  if (!label || !href) return null;
  const count = Number(r.count);
  const min = Number(r.min);
  return {
    label,
    href,
    count: Number.isFinite(count) ? count : 0,
    min: Number.isFinite(min) ? min : 0,
    ok: r.ok === true,
  };
}

/* --------------------------------- Halaman --------------------------------- */
export default function CompletenessAdmin() {
  const [items, setItems] = useState<CompletenessItem[]>([]);
  const [missingCount, setMissingCount] = useState(0);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await get<Record<string, unknown>>('/api/completeness');
      setError(null);
      const raw: unknown = res?.data;
      const list: unknown[] = Array.isArray(raw) ? raw : [];
      const parsed = list.map(toItem).filter((x): x is CompletenessItem => x !== null);
      setItems(parsed);
      const missing = Number(res?.missing_count);
      setMissingCount(Number.isFinite(missing) ? missing : parsed.filter((i) => !i.ok).length);
      const gen: unknown = res?.generated_at;
      setGeneratedAt(typeof gen === 'string' ? gen : null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat data kelengkapan.');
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

  return (
    <div className="page-enter space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy">Dasbor Kelengkapan Data</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Daftar data yang masih kosong per modul, dengan tombol menuju formulirnya.
          </p>
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          {generatedAt && !loading && (
            <p className="text-[12px] text-muted">Diperbarui {timeAgo(generatedAt)}</p>
          )}
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <Icon name="refresh" className="h-4 w-4" /> Muat Ulang
          </Button>
        </div>
      </div>

      {!loading &&
        (error && items.length > 0 ? (
          <Notice tone="warning">Pembaruan otomatis gagal: {error}. Data yang ditampilkan mungkin tidak terbaru.</Notice>
        ) : missingCount > 0 ? (
          <Notice tone="warning">Ada {missingCount} modul yang datanya belum lengkap.</Notice>
        ) : (
          <Notice tone="info">Semua modul inti sudah terisi. Kerja bagus!</Notice>
        ))}

      {loading ? (
        <LoadingBlock label="Memuat data kelengkapan…" />
      ) : error && items.length === 0 ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon="inbox"
          title="Belum ada data kelengkapan"
          description="Ringkasan kelengkapan data belum dapat dihitung. Silakan coba muat ulang beberapa saat lagi."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Card key={item.label} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[13px] font-semibold text-muted">{item.label}</p>
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                    item.ok ? 'bg-emerald-50' : 'bg-amber-50'
                  )}
                  aria-hidden="true"
                >
                  <Icon
                    name={item.ok ? 'check' : 'x'}
                    className={cn('h-4.5 w-4.5', item.ok ? 'text-success' : 'text-warning')}
                  />
                </span>
              </div>
              <p className="mt-2 font-display text-4xl font-bold tracking-tight text-navy">{item.count}</p>
              <p className="mt-1 text-[12px] text-muted">
                {item.ok ? 'Memenuhi batas minimum' : `Minimal ${item.min} data`}
              </p>
              <div className="mt-auto flex pt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    window.location.href = item.href;
                  }}
                >
                  Isi sekarang
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
