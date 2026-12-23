/**
 * AlumniPage — halaman publik /alumni.
 * Direktori alumni terverifikasi sekolah dengan filter tahun lulus, serta
 * formulir pendaftaran alumni (data tampil setelah diverifikasi admin; email
 * dan nomor HP tidak pernah ditampilkan publik).
 */
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Seo from '../../components/Seo';
import Icon from '../../components/Icon';
import { Avatar, Badge, Button, Card, Checkbox, EmptyState, ErrorState, Field, Input, LoadingBlock, Notice, PageHero, SectionHeading, Select, Textarea, UploadButton, cn, useToast } from '../../components/ui';
import { get, post } from '../../lib/api';
import { deviceParams } from '../../lib/device';
import { stripHtml } from '../../lib/format';

type AlumniRow = { id: number; full_name: string; graduation_year: string | null; class_name: string | null; education: string | null; occupation: string | null; photo_url: string | null; story: string | null };
type AlumniResponse = { data: AlumniRow[]; years: string[] };
type AlumniPostResponse = { ok: boolean; message: string };

const EMPTY_FORM = { full_name: '', graduation_year: '', class_name: '', education: '', occupation: '', email: '', phone: '', story: '' };

export default function AlumniPage() {
  const toast = useToast();
  const [year, setYear] = useState('');
  const [rows, setRows] = useState<AlumniRow[]>([]);
  const [years, setYears] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadedRef = useRef(false);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});

  const [form, setForm] = useState(EMPTY_FORM);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    if (document.visibilityState !== 'visible') return;
    try {
      const res = await get<AlumniResponse>(year ? `/api/alumni?year=${encodeURIComponent(year)}` : '/api/alumni');
      loadedRef.current = true;
      setRows(res?.data || []);
      setYears(res?.years || []);
      setError(null);
    } catch (e: unknown) {
      if (!loadedRef.current) setError((e as Error)?.message || 'Gagal memuat data alumni.');
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]);

  const toggleStory = (id: number) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.full_name.trim().length < 3) errs.full_name = 'Nama lengkap wajib diisi (minimal 3 karakter).';
    if (!consent) errs.consent = 'Persetujuan tampil publik wajib dicentang.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast.error('Lengkapi data yang wajib diisi terlebih dahulu.');
      return;
    }
    setSending(true);
    try {
      const res = await post<AlumniPostResponse>('/api/alumni', {
        full_name: form.full_name.trim(),
        graduation_year: form.graduation_year.trim() || undefined,
        class_name: form.class_name.trim() || undefined,
        education: form.education.trim() || undefined,
        occupation: form.occupation.trim() || undefined,
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        story: form.story.trim() || undefined,
        photo_url: photoUrl || undefined,
        consent: true,
        ...deviceParams(),
      });
      toast.success(res?.message || 'Pendaftaran terkirim. Data tampil setelah diverifikasi sekolah.');
      setForm(EMPTY_FORM);
      setPhotoUrl(null);
      setConsent(false);
      setErrors({});
      load();
    } catch (e: unknown) {
      toast.error((e as Error)?.message || 'Gagal mengirim pendaftaran.');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Seo title="Direktori Alumni — SMP Negeri 1 Amlapura" description="Direktori alumni SMP Negeri 1 Amlapura yang telah terverifikasi sekolah, beserta profil pendidikan, pekerjaan, dan kisah mereka." />
      <div className="page-enter">
        <PageHero
          title="Direktori Alumni"
          subtitle="Alumni yang telah terverifikasi sekolah."
          crumbs={[{ label: 'Beranda', to: '/' }, { label: 'Alumni' }]}
        />

        <section className="container-school py-10 sm:py-14">
          <SectionHeading
            eyebrow="Jejak Lulusan"
            title="Profil Alumni"
            description="Jelajahi profil alumni per angkatan. Gunakan filter tahun untuk menampilkan angkatan tertentu."
            action={
              <Field label="Filter tahun lulus">
                <Select value={year} onChange={(e) => setYear(e.target.value)} className="w-full sm:w-52">
                  <option value="">Semua Tahun</option>
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </Select>
              </Field>
            }
          />

          {loading ? (
            <LoadingBlock label="Memuat data alumni" />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : rows.length === 0 ? (
            <EmptyState
              icon="graduation-cap"
              title={year ? `Belum ada alumni terverifikasi untuk tahun ${year}` : 'Belum ada alumni terverifikasi'}
              description="Data alumni tampil di halaman ini setelah melalui proses verifikasi sekolah. Daftarkan diri Anda melalui formulir di bawah."
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {rows.map((a) => (
                <Card key={a.id} className="flex gap-4 p-5 rise sm:p-6">
                  <Avatar src={a.photo_url} name={a.full_name} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[16px] font-bold leading-snug text-navy">{a.full_name}</h3>
                      {a.graduation_year && <Badge tone="gold">Lulus {a.graduation_year}</Badge>}
                    </div>
                    {a.class_name && <p className="mt-0.5 text-[13px] text-muted">Kelas {a.class_name}</p>}
                    <div className="mt-3 space-y-1.5 text-[13px] leading-relaxed text-slate-600">
                      {a.education && (
                        <p>
                          <span className="font-semibold text-navy">Pendidikan: </span>
                          {a.education}
                        </p>
                      )}
                      {a.occupation && (
                        <p>
                          <span className="font-semibold text-navy">Pekerjaan: </span>
                          {a.occupation}
                        </p>
                      )}
                    </div>
                    {a.story && stripHtml(a.story, 4000) && (
                      <div className="mt-3 border-t border-line pt-3">
                        <p className={cn('text-sm leading-relaxed text-slate-600', !expanded[a.id] && 'line-clamp-4')}>{stripHtml(a.story, 4000)}</p>
                        {stripHtml(a.story, 4000).length >= 140 && (
                          <button type="button" onClick={() => toggleStory(a.id)} className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-academic hover:underline">
                            {expanded[a.id] ? 'Tampilkan lebih sedikit' : 'Baca selengkapnya'}
                            <Icon name={expanded[a.id] ? 'x' : 'arrow-right'} className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Formulir pendaftaran alumni */}
          <div className="mt-12 lg:mt-16">
            <SectionHeading
              eyebrow="Gabung ke Direktori"
              title="Daftarkan Diri Anda"
              description="Alumni SMP Negeri 1 Amlapura dipersilakan mendaftar agar dapat tampil pada direktori resmi sekolah."
            />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
              <Card className="p-6 rise sm:p-8">
                <form onSubmit={submit} className="space-y-4" noValidate>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Nama lengkap" required error={errors.full_name} className="sm:col-span-2">
                      <Input value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} placeholder="Nama lengkap Anda" maxLength={80} />
                    </Field>
                    <Field label="Tahun lulus">
                      <Input value={form.graduation_year} onChange={(e) => setForm((f) => ({ ...f, graduation_year: e.target.value }))} placeholder="Contoh: 2015" inputMode="numeric" maxLength={9} />
                    </Field>
                    <Field label="Kelas saat sekolah">
                      <Input value={form.class_name} onChange={(e) => setForm((f) => ({ ...f, class_name: e.target.value }))} placeholder="Contoh: IX C" maxLength={20} />
                    </Field>
                    <Field label="Pendidikan lanjut">
                      <Input value={form.education} onChange={(e) => setForm((f) => ({ ...f, education: e.target.value }))} placeholder="Contoh: S1 Teknik Sipil — UGM" maxLength={120} />
                    </Field>
                    <Field label="Pekerjaan">
                      <Input value={form.occupation} onChange={(e) => setForm((f) => ({ ...f, occupation: e.target.value }))} placeholder="Contoh: Konsultan konstruksi" maxLength={120} />
                    </Field>
                    <Field label="Email">
                      <Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="Alamat email (tidak tampil publik)" maxLength={80} />
                    </Field>
                    <Field label="Nomor HP">
                      <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="Nomor HP (tidak tampil publik)" inputMode="tel" maxLength={30} />
                    </Field>
                    <Field label="Cerita Anda di SMPN 1 Amlapura" className="sm:col-span-2">
                      <Textarea value={form.story} onChange={(e) => setForm((f) => ({ ...f, story: e.target.value }))} placeholder="Kenangan, prestasi, atau pesan untuk adik kelas" maxLength={1500} rows={4} />
                    </Field>
                    <Field label="Foto profil (opsional)" className="sm:col-span-2">
                      <div className="flex flex-wrap items-center gap-3">
                        <UploadButton folder="alumni" scope="public" accept="image/*" label="Unggah Foto" onUploaded={(url) => setPhotoUrl(url)} />
                        {photoUrl && (
                          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 py-1 pl-1 pr-3 text-[12px] font-semibold text-emerald-700">
                            <img src={photoUrl} alt="Pratinjau foto alumni" className="h-8 w-8 rounded-full object-cover" />
                            Foto siap
                          </span>
                        )}
                        {!photoUrl && <span className="text-[12px] text-muted">Belum ada foto.</span>}
                      </div>
                    </Field>
                  </div>
                  <div>
                    <Checkbox
                      checked={consent}
                      onChange={setConsent}
                      label="Saya setuju data saya ditampilkan publik setelah diverifikasi."
                    />
                    {errors.consent && <p className="mt-1.5 text-xs font-medium text-danger">{errors.consent}</p>}
                  </div>
                  <Button type="submit" loading={sending}>
                    <Icon name="check" className="h-4 w-4" />
                    Kirim Pendaftaran
                  </Button>
                </form>
              </Card>

              <div className="space-y-4">
                <Notice tone="info">
                  Data tampil hanya setelah diverifikasi admin. Email dan nomor HP tidak ditampilkan publik.
                </Notice>
                <Card className="p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-softblue text-academic">
                      <Icon name="shield-check" className="h-5 w-5" />
                    </span>
                    <h3 className="text-[15px] font-bold text-navy">Privasi Anda Terjaga</h3>
                  </div>
                  <ul className="mt-4 space-y-2.5 text-[13px] leading-relaxed text-slate-600">
                    <li className="flex gap-2">
                      <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      Kontak pribadi hanya digunakan sekolah untuk verifikasi.
                    </li>
                    <li className="flex gap-2">
                      <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      Anda dapat meminta pencabutan data melalui Tata Usaha.
                    </li>
                    <li className="flex gap-2">
                      <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      Direktori alumni dimoderasi untuk mencegah penyalahgunaan.
                    </li>
                  </ul>
                </Card>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
