import { fmtDate, fmtDateShort, statusLabel, timeAgo } from '../lib/format';
import { PublishBadge, StatusBadge, type ResourceConfig } from '../components/ResourceManager';
import { Badge } from '../components/ui';
import ExpandableText from '../components/ExpandableText';

const STATUS_OPTS = (list: string[]) => list.map((s) => ({ value: s, label: statusLabel(s) }));
const PUBLISH_FILTER = { key: 'is_published', label: 'Status', options: [{ value: 'true', label: 'Terbit' }, { value: 'false', label: 'Draf' }] };
const titleCell = (key = 'title') => ({ key, label: 'Judul', render: (r: any) => <span className="line-clamp-2 font-semibold text-navy">{r[key]}</span> });
const dateCell = (key = 'created_at', label = 'Dibuat') => ({ key, label, render: (r: any) => <span className="whitespace-nowrap text-xs text-muted">{fmtDate(r[key])}</span> });

export const RESOURCE_CONFIGS: Record<string, ResourceConfig> = {
  site_reviews: {
    resource: 'site_reviews', title: 'Ulasan & Bintang (Antrean)', icon: 'star', perm: 'services_queue.manage', statusField: 'status', statuses: ['pending', 'published', 'rejected'], canCreate: false,
    description: 'Ulasan pengunjung dari halaman /ulasan. Satu ulasan per perangkat — bila pengirim memperbarui, ulasan kembali ke antrean. Terbitkan setelah dicek.',
    columns: [
      { key: 'name', label: 'Pengirim', render: (r) => <span><span className="font-semibold text-navy">{r.name}</span>{r.role_label && <span className="block text-xs text-muted">{r.role_label}</span>}</span> },
      { key: 'rating', label: 'Bintang', render: (r) => <Badge tone={r.rating >= 4 ? 'green' : r.rating >= 3 ? 'amber' : 'red'}>{r.rating} / 5</Badge> },
      { key: 'comment', label: 'Ulasan', className: 'min-w-[220px] max-w-[420px]', render: (r) => <ExpandableText text={r.comment} lines={2} /> },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      dateCell('created_at', 'Waktu'),
    ],
    filters: [{ key: 'status', label: 'Status', options: STATUS_OPTS(['pending', 'published', 'rejected']) }],
    fields: [
      { name: 'status', label: 'Status', type: 'select', options: STATUS_OPTS(['pending', 'published', 'rejected']) },
      { name: 'name', label: 'Nama pengirim', type: 'text' },
      { name: 'comment', label: 'Ulasan', type: 'textarea', rows: 3 },
    ],
    emptyHint: 'Belum ada ulasan masuk.',
  },
  comments: {
    resource: 'comments', title: 'Komentar Berita (Moderasi)', icon: 'message-square', perm: 'services_queue.manage', statusField: 'status', statuses: ['pending', 'published', 'rejected', 'flagged'], canCreate: false,
    description: 'Komentar pembaca pada berita. Kata kasar ditandai otomatis (flagged). Terbitkan hanya komentar yang pantas.',
    columns: [
      { key: 'author_name', label: 'Pengirim', render: (r) => <span className="font-semibold text-navy">{r.author_name}</span> },
      { key: 'body', label: 'Komentar', className: 'min-w-[220px] max-w-[420px]', render: (r) => <ExpandableText text={r.body} lines={2} /> },
      { key: 'news_id', label: 'Berita', render: (r) => <span className="text-xs text-muted">#{r.news_id}</span> },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      dateCell('created_at', 'Waktu'),
    ],
    filters: [{ key: 'status', label: 'Status', options: STATUS_OPTS(['pending', 'published', 'rejected', 'flagged']) }],
    fields: [{ name: 'status', label: 'Status', type: 'select', options: STATUS_OPTS(['pending', 'published', 'rejected', 'flagged']) }],
    emptyHint: 'Belum ada komentar.',
  },
  lost_items: {
    resource: 'lost_items', title: 'Barang Hilang & Temuan', icon: 'inbox', perm: 'services_queue.manage', statusField: 'status', statuses: ['lost', 'found', 'returned', 'closed'],
    description: 'Laporan barang hilang/ditemukan dari halaman publik /barang-hilang. Kontak pelapor tidak tampil publik; klaim diproses lewat Tata Usaha.',
    columns: [
      { key: 'title', label: 'Barang', render: (r) => <span className="font-semibold text-navy">{r.title}</span> },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      { key: 'location', label: 'Lokasi' },
      { key: 'item_date', label: 'Tanggal', render: (r) => <span className="whitespace-nowrap text-xs">{fmtDate(r.item_date)}</span> },
      { key: 'reporter_contact', label: 'Kontak pelapor (internal)' },
      dateCell(),
    ],
    filters: [{ key: 'status', label: 'Status', options: STATUS_OPTS(['lost', 'found', 'returned', 'closed']) }],
    fields: [
      { name: 'title', label: 'Nama barang', type: 'text', required: true },
      { name: 'status', label: 'Status', type: 'select', options: STATUS_OPTS(['lost', 'found', 'returned', 'closed']) },
      { name: 'location', label: 'Lokasi', type: 'text' },
      { name: 'item_date', label: 'Tanggal kejadian', type: 'date' },
      { name: 'photo_url', label: 'URL foto', type: 'file', folder: 'barang-hilang' },
      { name: 'description', label: 'Deskripsi', type: 'textarea', rows: 2, span: 2 },
      { name: 'reporter_name', label: 'Nama pelapor (internal)', type: 'text' },
      { name: 'reporter_contact', label: 'Kontak pelapor (internal)', type: 'text' },
      { name: 'claimed_by', label: 'Diambil oleh (klaim)', type: 'text' },
      { name: 'is_published', label: 'Tampilkan di publik', type: 'toggle' },
    ],
    emptyHint: 'Belum ada laporan barang.',
  },
  alumni: {
    resource: 'alumni', title: 'Direktori Alumni', icon: 'graduation-cap', perm: 'services_queue.manage', statusField: 'status', statuses: ['pending', 'verified', 'rejected'],
    description: 'Pendaftaran alumni dari halaman publik /alumni. Verifikasi dahulu — baru tampil publik. Email dan HP tidak tampil publik.',
    columns: [
      { key: 'full_name', label: 'Nama', render: (r) => <span className="font-semibold text-navy">{r.full_name}</span> },
      { key: 'graduation_year', label: 'Lulus' },
      { key: 'occupation', label: 'Pekerjaan' },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      dateCell(),
    ],
    filters: [{ key: 'status', label: 'Status', options: STATUS_OPTS(['pending', 'verified', 'rejected']) }],
    fields: [
      { name: 'full_name', label: 'Nama lengkap', type: 'text', required: true },
      { name: 'status', label: 'Status', type: 'select', options: STATUS_OPTS(['pending', 'verified', 'rejected']) },
      { name: 'graduation_year', label: 'Tahun lulus', type: 'text' },
      { name: 'class_name', label: 'Kelas', type: 'text' },
      { name: 'education', label: 'Pendidikan lanjut', type: 'text' },
      { name: 'occupation', label: 'Pekerjaan', type: 'text' },
      { name: 'email', label: 'Email (internal)', type: 'text' },
      { name: 'phone', label: 'HP (internal)', type: 'text' },
      { name: 'photo_url', label: 'URL foto', type: 'file', folder: 'alumni' },
      { name: 'story', label: 'Cerita/kesan', type: 'textarea', rows: 3, span: 2 },
      { name: 'is_public', label: 'Tampilkan publik', type: 'toggle' },
    ],
    emptyHint: 'Belum ada pendaftaran alumni.',
  },
  extracurricular_members: {
    resource: 'extracurricular_members', title: 'Buku Ekskul — Minat Siswa', icon: 'trophy', perm: 'academics.manage', statusField: 'status', statuses: ['pending', 'active', 'left'],
    description: 'Pendaftaran minat siswa per ekskul (program). Aktifkan setelah pembina menyetujui.',
    columns: [
      { key: 'student_name', label: 'Siswa', render: (r) => <span className="font-semibold text-navy">{r.student_name}</span> },
      { key: 'class_name', label: 'Kelas' },
      { key: 'program_id', label: 'Ekskul', render: (r) => <span className="text-xs text-muted">#{r.program_id}</span> },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      dateCell(),
    ],
    filters: [{ key: 'status', label: 'Status', options: STATUS_OPTS(['pending', 'active', 'left']) }],
    fields: [
      { name: 'program_id', label: 'ID ekskul (lihat menu Profil → Program)', type: 'number', required: true },
      { name: 'student_name', label: 'Nama siswa', type: 'text', required: true },
      { name: 'class_name', label: 'Kelas', type: 'text' },
      { name: 'status', label: 'Status', type: 'select', options: STATUS_OPTS(['pending', 'active', 'left']) },
      { name: 'notes', label: 'Catatan', type: 'textarea', rows: 2, span: 2 },
    ],
    emptyHint: 'Belum ada pendaftaran minat ekskul.',
  },
  activity_logs: {
    resource: 'activity_logs', title: 'Buku Ekskul — Presensi & Kegiatan', icon: 'calendar-days', perm: 'academics.manage',
    description: 'Presensi dan catatan kegiatan pembina per ekskul. Rekap otomatis pada jumlah hadir.',
    columns: [
      { key: 'date', label: 'Tanggal', render: (r) => <span className="whitespace-nowrap text-xs">{fmtDate(r.date)}</span> },
      { key: 'activity', label: 'Kegiatan', render: (r) => <span className="font-semibold text-navy">{r.activity}</span> },
      { key: 'program_id', label: 'Ekskul', render: (r) => <span className="text-xs text-muted">#{r.program_id}</span> },
      { key: 'attendees', label: 'Hadir' },
      { key: 'coach_name', label: 'Pembina' },
      dateCell('created_at', 'Dicatat'),
    ],
    fields: [
      { name: 'program_id', label: 'ID ekskul', type: 'number', required: true },
      { name: 'date', label: 'Tanggal kegiatan', type: 'date', required: true },
      { name: 'activity', label: 'Kegiatan', type: 'text', required: true },
      { name: 'attendees', label: 'Jumlah hadir', type: 'number' },
      { name: 'coach_name', label: 'Pembina', type: 'text' },
      { name: 'note', label: 'Catatan', type: 'textarea', rows: 2, span: 2 },
    ],
    emptyHint: 'Belum ada catatan kegiatan ekskul.',
  },
  counseling_slots: {
    resource: 'counseling_slots', title: 'Konsultasi BK — Jadwal', icon: 'clock', perm: 'services_queue.manage',
    description: 'Slot konsultasi BK. Data ini PRIVAT: tidak tampil publik dan tidak dicatat di analitik.',
    columns: [
      { key: 'date', label: 'Tanggal', render: (r) => <span className="whitespace-nowrap text-xs">{fmtDate(r.date)}</span> },
      { key: 'start_time', label: 'Mulai' },
      { key: 'end_time', label: 'Selesai' },
      { key: 'counselor_name', label: 'Guru BK' },
      { key: 'is_open', label: 'Buka', render: (r) => <PublishBadge published={r.is_open} /> },
    ],
    fields: [
      { name: 'date', label: 'Tanggal', type: 'date', required: true },
      { name: 'start_time', label: 'Jam mulai (mis. 09:00)', type: 'text', required: true },
      { name: 'end_time', label: 'Jam selesai', type: 'text' },
      { name: 'counselor_name', label: 'Guru BK', type: 'text' },
      { name: 'location', label: 'Tempat', type: 'text' },
      { name: 'is_open', label: 'Slot terbuka', type: 'toggle' },
      { name: 'notes', label: 'Catatan', type: 'textarea', rows: 2 },
    ],
    emptyHint: 'Belum ada slot konsultasi.',
  },
  counseling_bookings: {
    resource: 'counseling_bookings', title: 'Konsultasi BK — Pemesanan', icon: 'message-square-warning', perm: 'services_queue.manage', statusField: 'status', statuses: ['pending', 'confirmed', 'done', 'cancelled'], canCreate: false,
    description: 'Pemesanan slot oleh siswa melalui wali kelas/TU. Privasi terjaga: isi hanya untuk petugas BK.',
    columns: [
      { key: 'requester_name', label: 'Pemesan', render: (r) => <span className="font-semibold text-navy">{r.requester_name}</span> },
      { key: 'topic', label: 'Topik' },
      { key: 'slot_id', label: 'Slot', render: (r) => <span className="text-xs text-muted">#{r.slot_id}</span> },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      dateCell(),
    ],
    filters: [{ key: 'status', label: 'Status', options: STATUS_OPTS(['pending', 'confirmed', 'done', 'cancelled']) }],
    fields: [
      { name: 'status', label: 'Status', type: 'select', options: STATUS_OPTS(['pending', 'confirmed', 'done', 'cancelled']) },
      { name: 'notes', label: 'Catatan petugas', type: 'textarea', rows: 3 },
    ],
    emptyHint: 'Belum ada pemesanan konsultasi.',
  },
  module_status: {
    resource: 'module_status', title: 'Status Modul', icon: 'list', perm: ['settings.manage', 'dashboard.view'], canCreate: false, canDelete: false,
    description: 'Status jujur setiap modul sesuai definisi: Planned, In development, Awaiting configuration, Ready for UAT, Production verified, Disabled.',
    columns: [{ key: 'name', label: 'Modul', render: (r) => <span className="font-semibold text-navy">{r.name}</span> }, { key: 'status', label: 'Status', render: (r) => <Badge tone={r.status === 'Ready for UAT' ? 'green' : r.status === 'Awaiting configuration' ? 'amber' : r.status === 'Disabled' ? 'slate' : 'blue'}>{r.status}</Badge> }, { key: 'notes', label: 'Catatan', className: 'min-w-[240px] max-w-[420px]', render: (r) => <ExpandableText text={r.notes} lines={2} /> }],
    fields: [{ name: 'status', label: 'Status', type: 'select', options: ['Planned', 'In development', 'Awaiting configuration', 'Ready for UAT', 'Production verified', 'Disabled'].map((v) => ({ value: v, label: v })) }, { name: 'notes', label: 'Catatan', type: 'textarea', rows: 4 }],
  },
};
