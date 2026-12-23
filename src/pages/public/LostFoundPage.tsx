/**
 * LostFoundPage — halaman publik /barang-hilang.
 * Papan informasi barang hilang & temuan sekolah: filter status via Tabs,
 * formulir lapor (judul, lokasi, tanggal, foto opsional, pelapor), dan daftar
 * barang. Kontak pelapor tidak pernah tampil publik demi keamanan.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Seo from '../../components/Seo';
import Icon from '../../components/Icon';
import { Badge, Button, Card, EmptyState, ErrorState, Field, Input, LoadingBlock, Notice, PageHero, Select, Tabs, Textarea, UploadButton, cn, useToast } from '../../components/ui';
import { get, post } from '../../lib/api';
import { deviceParams } from '../../lib/device';
import { fmtDateShort } from '../../lib/format';

type LostItem = { id: number; title: string; description: string | null; photo_url: string | null; location: string | null; status: string; item_date: string | null; created_at: string };
type LostPostResponse = { ok: boolean; message: string };

const EMPTY_FORM = { title: '', description: '', location: '', item_date: '', status: 'lost', reporter_name: '', reporter_contact: '' };

function isImage(url?: string | null) {
  return !!url && /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(url);
}

export default function LostFoundPage() {
  const toast = useToast();
  const [items, setItems] = useState<LostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadedRef = useRef(false);

  const [tab, setTab] = useState('semua');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    if (document.visibilityState !== 'visible') return;
    try {
      const res = await get<{ data: LostItem[] }>('/api/lost-items?limit=48');
      loadedRef.current = true;
      setItems(res?.data || []);
      setError(null);
    } catch (e: unknown) {
      if (!loadedRef.current) setError((e as Error)?.message || 'Gagal memuat daftar barang.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]);

  const counts = useMemo(
    () => ({
      semua: items.length,
      lost: items.filter((i) => i.status === 'lost').length,
      found: items.filter((i) => i.status === 'found').length,
    }),
    [items]
  );

  const visible = useMemo(
    () => (tab === 'semua' ? items : items.filter((i) => i.status === tab)),
    [items, tab]
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.title.trim().length < 3) errs.title = 'Judul barang wajib diisi (minimal 3 karakter).';
    if (!form.reporter_name.trim()) errs.reporter_name = 'Nama pelapor wajib diisi.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast.error('Lengkapi data yang wajib diisi terlebih dahulu.');
      return;
    }
    setSending(true);
    try {
      const res = await post<LostPostResponse>('/api/lost-items', {
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        photo_url: photoUrl || undefined,
        location: form.location.trim() || undefined,
        status: form.status === 'found' ? 'found' : 'lost',
        item_date: /^\d{4}-\d{2}-\d{2}$/.test(form.item_date) ? form.item_date : undefined,
        reporter_name: form.reporter_name.trim(),
        reporter_contact: form.reporter_contact.trim(),
        ...deviceParams(),
      });
      toast.success(res?.message || 'Laporan terkirim.');
      setForm(EMPTY_FORM);
      setPhotoUrl(null);
      setErrors({});
      setFormOpen(false);
      load();
    } catch (e: unknown) {
      toast.error((e as Error)?.message || 'Gagal mengirim laporan.');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Seo title="Barang Hilang & Temuan — SMP Negeri 1 Amlapura" description="Papan informasi barang hilang dan temuan di lingkungan SMP Negeri 1 Amlapura. Laporkan barang hilang atau barang temuan Anda." />
      <div className="page-enter">
        <PageHero
          title="Barang Hilang & Temuan"
          subtitle="Papan informasi barang hilang dan barang temuan di lingkungan sekolah. Klaim dan penyerahan dilakukan melalui ruang Tata Usaha."
          crumbs={[{ label: 'Beranda', to: '/' }, { label: 'Barang Hilang & Temuan' }]}
        />

        <section className="container-school py-10 sm:py-14">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Tabs
              tabs={[
                { key: 'semua', label: 'Semua', count: counts.semua },
                { key: 'lost', label: 'Hilang', count: counts.lost },
                { key: 'found', label: 'Ditemukan', count: counts.found },
              ]}
              active={tab}
              onChange={setTab}
              className="max-w-full flex-1 sm:flex-none"
            />
            <Button variant={formOpen ? 'outline' : 'gold'} onClick={() => setFormOpen((v) => !v)}>
              <Icon name={formOpen ? 'x' : 'plus'} className="h-4 w-4" />
              {formOpen ? 'Tutup Formulir' : 'Laporkan Barang'}
            </Button>
          </div>

          {formOpen && (
            <Card className="mb-8 p-6 rise sm:p-8">
              <h2 className="text-lg font-bold text-navy">Formulir Laporan Barang</h2>
              <p className="mt-1 text-[13px] text-muted">
                Isi data barang hilang atau barang yang Anda temukan. Laporan tampil publik segera setelah terkirim.
              </p>
              <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Judul barang" required error={errors.title} className="sm:col-span-2">
                    <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Contoh: Tas ransel warna biru" maxLength={120} />
                  </Field>
                  <Field label="Status" required>
                    <Select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                      <option value="lost">Hilang</option>
                      <option value="found">Ditemukan</option>
                    </Select>
                  </Field>
                  <Field label="Tanggal kejadian">
                    <Input type="date" value={form.item_date} onChange={(e) => setForm((f) => ({ ...f, item_date: e.target.value }))} />
                  </Field>
                  <Field label="Lokasi">
                    <Input value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} placeholder="Contoh: Lapangan basket / Perpustakaan" maxLength={120} />
                  </Field>
                  <Field label="Nama pelapor" required error={errors.reporter_name}>
                    <Input value={form.reporter_name} onChange={(e) => setForm((f) => ({ ...f, reporter_name: e.target.value }))} placeholder="Nama Anda" maxLength={60} />
                  </Field>
                  <Field label="Deskripsi" className="sm:col-span-2">
                    <Textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Ciri-ciri barang, isi, atau detail lain yang membantu pengenalan" maxLength={1500} rows={3} />
                  </Field>
                  <Field label="Kontak pelapor (WA/HP)" hint="Kontak hanya dilihat pihak sekolah dan tidak pernah tampil publik.">
                    <Input value={form.reporter_contact} onChange={(e) => setForm((f) => ({ ...f, reporter_contact: e.target.value }))} placeholder="Contoh: 0812xxxxxxx" maxLength={60} />
                  </Field>
                  <Field label="Foto barang (opsional)">
                    <div className="flex flex-wrap items-center gap-3">
                      <UploadButton folder="barang-hilang" scope="public" accept="image/*" label="Unggah Foto" onUploaded={(url) => setPhotoUrl(url)} />
                      {photoUrl && isImage(photoUrl) && (
                        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 py-1 pl-1 pr-3 text-[12px] font-semibold text-emerald-700">
                          <img src={photoUrl} alt="Pratinjau foto barang" className="h-8 w-8 rounded-full object-cover" />
                          Foto siap
                        </span>
                      )}
                      {!photoUrl && <span className="text-[12px] text-muted">Belum ada foto.</span>}
                    </div>
                  </Field>
                </div>
                <Notice tone="info" className="text-[13px]">
                  Klaim barang melalui ruang Tata Usaha (jam layanan sekolah). Kontak pelapor tidak ditampilkan demi keamanan.
                </Notice>
                <Button type="submit" loading={sending}>
                  <Icon name="send" className="h-4 w-4" />
                  Kirim Laporan
                </Button>
              </form>
            </Card>
          )}

          {loading ? (
            <LoadingBlock label="Memuat daftar barang" />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : visible.length === 0 ? (
            <EmptyState
              icon="inbox"
              title={tab === 'semua' ? 'Belum ada laporan barang' : tab === 'lost' ? 'Belum ada laporan barang hilang' : 'Belum ada laporan barang ditemukan'}
              description="Laporan yang Anda kirim akan tampil pada papan ini untuk membantu proses pengembalian barang."
              action={
                <Button variant="gold" size="sm" onClick={() => setFormOpen(true)}>
                  <Icon name="plus" className="h-4 w-4" /> Laporkan Barang
                </Button>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((it) => (
                <Card key={it.id} className="overflow-hidden rise">
                  <div className="relative h-40 bg-softblue">
                    {it.photo_url && isImage(it.photo_url) ? (
                      <img src={it.photo_url} alt={it.title} className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-academic">
                        <Icon name="inbox" className="h-8 w-8 opacity-60" />
                        <span className="text-[12px] font-medium text-slate-500">Tanpa foto</span>
                      </div>
                    )}
                    <span className="absolute left-3 top-3">
                      <Badge tone={it.status === 'found' ? 'gold' : 'navy'} className="bg-white/90">
                        {it.status === 'found' ? 'Ditemukan' : 'Hilang'}
                      </Badge>
                    </span>
                  </div>
                  <div className="p-5">
                    <h3 className="text-[16px] font-bold leading-snug text-navy">{it.title}</h3>
                    {it.description && <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-slate-600">{it.description}</p>}
                    <div className={cn('mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-muted')}>
                      {it.location && (
                        <span className="inline-flex items-center gap-1.5">
                          <Icon name="map-pin" className="h-3.5 w-3.5" />
                          {it.location}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <Icon name="clock" className="h-3.5 w-3.5" />
                        {fmtDateShort(it.item_date || it.created_at)}
                      </span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {!loading && !error && items.length > 0 && (
            <p className="mt-6 text-center text-[13px] text-muted">
              Klaim barang melalui ruang Tata Usaha (jam layanan sekolah). Kontak pelapor tidak ditampilkan demi keamanan.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
