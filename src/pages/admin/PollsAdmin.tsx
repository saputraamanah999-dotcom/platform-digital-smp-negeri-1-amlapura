import { useCallback, useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  Input,
  LoadingBlock,
  Modal,
  Notice,
  Select,
  StatCard,
  Textarea,
  useToast,
} from '../../components/ui';
import { get, post } from '../../lib/api';
import { fmtDateShort } from '../../lib/format';

/* ---------------------------------- Tipe ---------------------------------- */
type PollStatus = 'draft' | 'open' | 'closed';
type AdminRow = Record<string, unknown>;
type AdminList<T> = { data: T[]; total: number; page: number; pages: number };
type CreateResult = { data?: AdminRow; id?: unknown };

type Poll = {
  id: number;
  question: string;
  description: string | null;
  status: PollStatus;
  start_date: string | null;
  end_date: string | null;
};

type PollOption = { id: number; poll_id: number; label: string; sort_order: number };
type PollVote = { id: number; poll_id: number; option_id: number; device_hash: string | null };

type ResultsData = { options: PollOption[]; votes: PollVote[] };

/* -------------------------------- Konstanta -------------------------------- */
const POLLS_MAX_PAGES = 5;
const OPTIONS_MAX_PAGES = 5;
const VOTES_MAX_PAGES = 10;

const STATUS_TONE: Record<PollStatus, 'gold' | 'blue' | 'navy'> = {
  draft: 'gold',
  open: 'blue',
  closed: 'navy',
};
const STATUS_LABEL: Record<PollStatus, string> = {
  draft: 'Draf',
  open: 'Aktif',
  closed: 'Ditutup',
};

/* ------------------------------- Konversi data ------------------------------ */
function asNullableText(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v : null;
}

function asStatus(v: unknown): PollStatus {
  return v === 'open' || v === 'closed' ? v : 'draft';
}

function toPoll(row: AdminRow): Poll {
  return {
    id: Number(row.id) || 0,
    question: asNullableText(row.question) ?? 'Tanpa pertanyaan',
    description: asNullableText(row.description),
    status: asStatus(row.status),
    start_date: asNullableText(row.start_date),
    end_date: asNullableText(row.end_date),
  };
}

function toOption(row: AdminRow): PollOption {
  const sort = Number(row.sort_order);
  return {
    id: Number(row.id) || 0,
    poll_id: Number(row.poll_id) || 0,
    label: asNullableText(row.label) ?? 'Tanpa label',
    sort_order: Number.isFinite(sort) ? sort : 0,
  };
}

function toVote(row: AdminRow): PollVote {
  return {
    id: Number(row.id) || 0,
    poll_id: Number(row.poll_id) || 0,
    option_id: Number(row.option_id) || 0,
    device_hash: asNullableText(row.device_hash),
  };
}

function asDateInput(v: string | null): string {
  return v ? v.slice(0, 10) : '';
}

function periodLabel(p: Poll): string {
  if (!p.start_date && !p.end_date) return 'Tanpa periode';
  return `${fmtDateShort(p.start_date)} – ${fmtDateShort(p.end_date)}`;
}

/* ------------------------------- Ambil data -------------------------------- */
async function fetchAllRows(resource: string, maxPages: number): Promise<AdminRow[]> {
  const first = await get<AdminList<AdminRow>>(`/api/admin?resource=${resource}&page=1&limit=100`);
  const pages = Math.min(Number.isFinite(first.pages) ? first.pages : 1, maxPages);
  const all: AdminRow[] = Array.isArray(first.data) ? [...first.data] : [];
  for (let p = 2; p <= pages; p++) {
    const next = await get<AdminList<AdminRow>>(`/api/admin?resource=${resource}&page=${p}&limit=100`);
    if (Array.isArray(next.data)) all.push(...next.data);
  }
  return all;
}

/* --------------------------------- Halaman --------------------------------- */
export default function PollsAdmin() {
  const toast = useToast();
  const [polls, setPolls] = useState<Poll[]>([]);
  const [votesTotal, setVotesTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  /* Form buat/edit */
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Poll | null>(null);
  const [question, setQuestion] = useState('');
  const [description, setDescription] = useState('');
  const [formStatus, setFormStatus] = useState<PollStatus>('draft');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [saving, setSaving] = useState(false);

  /* Hapus */
  const [deleteTarget, setDeleteTarget] = useState<Poll | null>(null);
  const [deleting, setDeleting] = useState(false);

  /* Hasil suara */
  const [resultsFor, setResultsFor] = useState<Poll | null>(null);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultsError, setResultsError] = useState<string | null>(null);
  const [resultsData, setResultsData] = useState<ResultsData | null>(null);

  const load = useCallback(async () => {
    try {
      const all: AdminRow[] = await fetchAllRows('polls', POLLS_MAX_PAGES);
      setError(null);
      setPolls(all.map(toPoll));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat data jajak pendapat.');
    } finally {
      setLoading(false);
    }
    try {
      const votes = await get<AdminList<AdminRow>>('/api/admin?resource=poll_votes&page=1&limit=100');
      setVotesTotal(Number.isFinite(votes.total) ? votes.total : Array.isArray(votes.data) ? votes.data.length : 0);
    } catch {
      /* total suara bersifat pelengkap; kegagalan tidak mengganggu daftar utama */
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

  /* --------------------------------- Aksi ---------------------------------- */
  const openCreate = () => {
    setEditing(null);
    setQuestion('');
    setDescription('');
    setFormStatus('draft');
    setStartDate('');
    setEndDate('');
    setOptions(['', '']);
    setFormOpen(true);
  };

  const openEdit = (p: Poll) => {
    setEditing(p);
    setQuestion(p.question);
    setDescription(p.description ?? '');
    setFormStatus(p.status);
    setStartDate(asDateInput(p.start_date));
    setEndDate(asDateInput(p.end_date));
    setOptions(['', '']);
    setFormOpen(true);
  };

  const updateOption = (index: number, value: string) => {
    setOptions((prev) => prev.map((o, i) => (i === index ? value : o)));
  };
  const addOption = () => setOptions((prev) => (prev.length >= 4 ? prev : [...prev, '']));
  const removeOption = (index: number) => {
    setOptions((prev) => (prev.length <= 2 ? prev : prev.filter((_, i) => i !== index)));
  };

  const saveForm = async () => {
    const q = question.trim();
    if (!q) {
      toast.error('Pertanyaan jajak pendapat wajib diisi.');
      return;
    }
    const cleanOptions = options.map((o) => o.trim()).filter(Boolean);
    if (!editing && cleanOptions.length < 2) {
      toast.error('Minimal dua opsi jawaban harus diisi.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await post('/api/admin?resource=polls', {
          action: 'update',
          id: editing.id,
          question: q,
          description: description.trim(),
          status: formStatus,
          start_date: startDate,
          end_date: endDate,
        });
        toast.success('Jajak pendapat berhasil diperbarui.');
      } else {
        const res = await post<CreateResult>('/api/admin?resource=polls', {
          action: 'create',
          question: q,
          description: description.trim(),
          status: formStatus,
          start_date: startDate,
          end_date: endDate,
        });
        const newId = Number(res?.data?.id ?? res?.id ?? 0);
        toast.success('Jajak pendapat berhasil dibuat.');
        if (!Number.isFinite(newId) || newId <= 0) {
          toast.error('Opsi jawaban tidak dapat disimpan karena ID hasil tidak terbaca.');
        } else {
          let failed = 0;
          for (let i = 0; i < cleanOptions.length; i++) {
            try {
              await post('/api/admin?resource=poll_options', {
                action: 'create',
                poll_id: newId,
                label: cleanOptions[i],
                sort_order: i,
              });
            } catch {
              failed += 1;
            }
          }
          if (failed > 0) toast.error(`${failed} opsi jawaban gagal disimpan. Periksa kembali pada daftar jajak pendapat.`);
        }
      }
      setFormOpen(false);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal menyimpan jajak pendapat.');
    } finally {
      setSaving(false);
    }
  };

  const setPollStatus = async (p: Poll, status: PollStatus) => {
    setBusyId(p.id);
    try {
      await post('/api/admin?resource=polls', { action: 'update', id: p.id, status });
      toast.success(status === 'open' ? 'Jajak pendapat berhasil dibuka.' : 'Jajak pendapat berhasil ditutup.');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal memperbarui status jajak pendapat.');
    } finally {
      setBusyId(null);
    }
  };

  const removePoll = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await post('/api/admin?resource=polls', { action: 'delete', ids: [deleteTarget.id] });
      toast.success('Jajak pendapat berhasil dihapus beserta seluruh opsinya.');
      setDeleteTarget(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal menghapus jajak pendapat.');
    } finally {
      setDeleting(false);
    }
  };

  const openResults = async (p: Poll) => {
    setResultsFor(p);
    setResultsLoading(true);
    setResultsError(null);
    setResultsData(null);
    try {
      const [optionRows, voteRows] = await Promise.all([
        fetchAllRows('poll_options', OPTIONS_MAX_PAGES),
        fetchAllRows('poll_votes', VOTES_MAX_PAGES),
      ]);
      setResultsData({
        options: optionRows
          .map(toOption)
          .filter((o) => o.poll_id === p.id)
          .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id),
        votes: voteRows.map(toVote).filter((v) => v.poll_id === p.id),
      });
    } catch (e) {
      setResultsError(e instanceof Error ? e.message : 'Gagal memuat hasil suara.');
    } finally {
      setResultsLoading(false);
    }
  };

  /* -------------------------------- Render --------------------------------- */
  const openCount = polls.filter((p) => p.status === 'open').length;
  const totalVotes = resultsData ? resultsData.votes.length : 0;
  const uniqueDevices = resultsData
    ? new Set(resultsData.votes.map((v) => v.device_hash || `id-${v.id}`)).size
    : 0;

  return (
    <div className="page-enter space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy">Jajak Pendapat</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Kelola jajak pendapat yang tampil pada beranda situs. Buka jajak pendapat agar pengunjung dapat memberikan
            suara, lalu tutup setelah periode pengumpulan suara berakhir.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <Icon name="refresh" className="h-4 w-4" /> Muat ulang
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Icon name="plus" className="h-4 w-4" /> Buat Jajak Pendapat
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Jajak Pendapat" value={polls.length} icon="message-square" tone="navy" hint="Seluruh periode" />
        <StatCard label="Aktif" value={openCount} icon="check" tone="gold" hint="Berstatus buka" />
        <StatCard label="Total Suara" value={votesTotal} icon="users" tone="blue" hint="Dari seluruh pengunjung" />
      </div>

      {!loading && error && polls.length > 0 && (
        <Notice tone="warning">Pembaruan otomatis gagal: {error}. Data yang ditampilkan mungkin tidak terbaru.</Notice>
      )}

      {loading ? (
        <LoadingBlock label="Memuat jajak pendapat…" />
      ) : error && polls.length === 0 ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : polls.length === 0 ? (
        <EmptyState
          icon="inbox"
          title="Belum ada jajak pendapat"
          description="Buat jajak pendapat pertama untuk menggali pendapat pengunjung mengenai layanan sekolah."
          action={
            <Button onClick={openCreate}>
              <Icon name="plus" className="h-4 w-4" /> Buat Jajak Pendapat
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {polls.map((p) => (
            <Card key={p.id} className="p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={STATUS_TONE[p.status]} dot>
                      {STATUS_LABEL[p.status]}
                    </Badge>
                    <span className="text-[12px] text-muted">{periodLabel(p)}</span>
                  </div>
                  <p className="mt-1.5 text-[15px] font-bold leading-snug text-navy">{p.question}</p>
                  {p.description && (
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-600">{p.description}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 lg:justify-end">
                  <Button size="sm" variant="soft" onClick={() => void openResults(p)}>
                    <Icon name="users" className="h-4 w-4" /> Lihat Suara
                  </Button>
                  {p.status !== 'open' ? (
                    <Button
                      size="sm"
                      variant="gold"
                      loading={busyId === p.id}
                      disabled={busyId !== null && busyId !== p.id}
                      onClick={() => void setPollStatus(p, 'open')}
                    >
                      <Icon name="check" className="h-4 w-4" /> Buka
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      loading={busyId === p.id}
                      disabled={busyId !== null && busyId !== p.id}
                      onClick={() => void setPollStatus(p, 'closed')}
                    >
                      <Icon name="x" className="h-4 w-4" /> Tutup
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => openEdit(p)}>
                    <Icon name="edit" className="h-4 w-4" /> Edit
                  </Button>
                  <Button size="sm" variant="ghost" className="text-danger" onClick={() => setDeleteTarget(p)}>
                    <Icon name="trash" className="h-4 w-4" /> Hapus
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ------------------------- Modal buat / edit ------------------------- */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Jajak Pendapat' : 'Buat Jajak Pendapat'}
        description={
          editing
            ? 'Perbarui pertanyaan, deskripsi, periode, dan status jajak pendapat.'
            : 'Lengkapi pertanyaan beserta minimal dua opsi jawaban untuk pengunjung situs.'
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button onClick={() => void saveForm()} loading={saving}>
              {editing ? 'Simpan Perubahan' : 'Simpan'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Pertanyaan" required>
            <Input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Contoh: Bagaimana penilaian Anda terhadap layanan perpustakaan sekolah?"
            />
          </Field>
          <Field label="Deskripsi">
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Keterangan tambahan mengenai jajak pendapat (opsional)."
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Status">
              <Select value={formStatus} onChange={(e) => setFormStatus(e.target.value as PollStatus)}>
                <option value="draft">Draf</option>
                <option value="open">Aktif</option>
                <option value="closed">Ditutup</option>
              </Select>
            </Field>
            <Field label="Tanggal mulai">
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </Field>
            <Field label="Tanggal selesai">
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </Field>
          </div>
          {!editing && (
            <div>
              <p className="mb-2 text-[13px] font-semibold text-navy">
                Opsi jawaban <span className="text-danger">*</span>
              </p>
              <div className="space-y-2">
                {options.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input
                      value={opt}
                      onChange={(e) => updateOption(i, e.target.value)}
                      placeholder={`Opsi ${i + 1}`}
                      aria-label={`Opsi jawaban ${i + 1}`}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-danger"
                      disabled={options.length <= 2}
                      onClick={() => removeOption(i)}
                      aria-label={`Hapus opsi ${i + 1}`}
                    >
                      <Icon name="trash" className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <Button type="button" variant="outline" size="sm" disabled={options.length >= 4} onClick={addOption}>
                  <Icon name="plus" className="h-4 w-4" /> Tambah opsi
                </Button>
                <p className="text-[12px] text-muted">Minimal 2, maksimal 4 opsi jawaban.</p>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* --------------------------- Modal hasil suara --------------------------- */}
      <Modal
        open={resultsFor !== null}
        onClose={() => setResultsFor(null)}
        title="Hasil Suara"
        description={resultsFor?.question}
        footer={
          <Button variant="outline" onClick={() => setResultsFor(null)}>
            Tutup
          </Button>
        }
      >
        {resultsLoading ? (
          <LoadingBlock label="Menghitung hasil suara…" />
        ) : resultsError ? (
          <ErrorState
            message={resultsError}
            onRetry={() => {
              if (resultsFor) void openResults(resultsFor);
            }}
          />
        ) : resultsData && resultsData.options.length === 0 ? (
          <EmptyState icon="inbox" title="Belum ada opsi jawaban" description="Tambahkan opsi jawaban terlebih dahulu." />
        ) : resultsData ? (
          <div className="space-y-4">
            <p className="text-[12px] text-muted">
              Total {totalVotes} suara dari {uniqueDevices} perangkat unik.
            </p>
            {resultsData.options.map((o) => {
              const optionVotes = resultsData.votes.filter((v) => v.option_id === o.id);
              const pct = totalVotes > 0 ? Math.round((optionVotes.length / totalVotes) * 100) : 0;
              const devices = new Set(optionVotes.map((v) => v.device_hash || `id-${v.id}`)).size;
              return (
                <div key={o.id} className="rounded-2xl border border-line p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[14px] font-semibold text-navy">{o.label}</p>
                    <p className="text-[12px] text-muted">
                      {optionVotes.length} suara · {pct}% · {devices} perangkat
                    </p>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-softblue">
                    <div className="h-full rounded-full bg-academic transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus Jajak Pendapat"
        message={
          deleteTarget
            ? `Hapus jajak pendapat "${deleteTarget.question}"? Seluruh opsi dan suara yang terkait akan ikut terhapus dan tindakan ini tidak dapat dibatalkan.`
            : ''
        }
        confirmLabel="Hapus"
        loading={deleting}
        onConfirm={() => void removePoll()}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
