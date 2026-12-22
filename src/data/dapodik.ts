/**
 * Data resmi sekolah — sumber: Data Pokok Pendidikan (Dapodik) Kemendikdasmen,
 * Semester Ganjil 2026/2027, diperbarui 21 Desember 2026.
 *
 * Pemakaian:
 *  - Nilai awal (fallback) untuk halaman publik ketika tabel `school_*` di
 *    Supabase belum dibuat/diisi — website langsung tampil tanpa tulisan
 *    "Menunggu data".
 *  - Referensi seeder pada sql/02_data_dan_akses.sql (data yang sama).
 *  - Admin dapat mengganti seluruh nilai ini melalui menu Admin → Data Sekolah;
 *    ketika tabel sudah ada, data database yang menang di atas fallback ini.
 *
 * Catatan kejujuran: tidak ada data yang dikarang. Tanggal SK Pendirian pada
 * Dapodik tertulis 1970-01-01 (keliru) sehingga sengaja tidak ditampilkan.
 */

export const DAPODIK_META = {
  source: 'Data Pokok Pendidikan (Dapodik) Kemendikdasmen',
  semester: 'Ganjil 2026/2027',
  updated: '21 Desember 2026',
  url: 'https://dapo.kemendikdasmen.go.id/',
} as const;

export const SCHOOL_PROFILE = {
  npsn: '50102776',
  name: 'SMP Negeri 1 Amlapura',
  level: 'SMP',
  status: 'Negeri',
  accreditation: 'A',
  principal: 'I Gusti Bagus Putra',
  ownership: 'Pemerintah Daerah',
  sk_pendirian: '5145/B/III/1956',
  sk_izin_operasional: 'Peraturan Bupati Karangasem Nomor 4 Tahun 2026 (17-03-2026)',
  address: 'Jl. Ngurah Rai Amlapura, Susuan, Kec. Karangasem, Kab. Karangasem, Bali 80811',
  lat: -8.4336,
  lng: 115.6114,
  phone: '(0363) 21288',
  email: 'info@smpn1amlapura.sch.id',
  electricity: 'PLN, 13.200 VA',
  internet: 'Telkomsel, wireless dedicated, 15 Mbps',
  bosp: 'Ya',
} as const;

export const SCHOOL_STATS = {
  students: 948,
  studentsMale: 457,
  studentsFemale: 491,
  rombel: 29,
  teachers: 43,
  staff: 14,
  ptkTotal: 57,
} as const;

/** Sarana & kondisi ruang (jumlah per kondisi kerusakan). */
export type FacilityRow = {
  name: string;
  total: number;
  baik: number;
  ringan: number;
  sedang: number;
  berat: number;
  desc: string;
  icon: string;
};

export const SCHOOL_FACILITIES: FacilityRow[] = [
  { name: 'Ruang Kelas', total: 18, baik: 0, ringan: 5, sedang: 10, berat: 3, desc: 'Tempat murid belajar, berdiskusi, dan bertumbuh bersama.', icon: 'school' },
  { name: 'Perpustakaan', total: 1, baik: 0, ringan: 1, sedang: 0, berat: 0, desc: 'Ruang membaca dan mencari sumber pengetahuan.', icon: 'library' },
  { name: 'Ruang Kepala Sekolah', total: 1, baik: 0, ringan: 0, sedang: 0, berat: 1, desc: 'Ruang kerja dan layanan kepala sekolah.', icon: 'building' },
  { name: 'Ruang Guru', total: 1, baik: 0, ringan: 1, sedang: 0, berat: 0, desc: 'Ruang kerja guru dan tempat bimbingan murid.', icon: 'users' },
  { name: 'Ruang Tata Usaha', total: 1, baik: 0, ringan: 0, sedang: 1, berat: 0, desc: 'Layanan administrasi sekolah.', icon: 'file-text' },
  { name: 'Ruang UKS', total: 1, baik: 1, ringan: 0, sedang: 0, berat: 0, desc: 'Layanan kesehatan sekolah bagi warga sekolah.', icon: 'heart' },
  { name: 'Toilet Siswa', total: 4, baik: 2, ringan: 0, sedang: 2, berat: 0, desc: 'Toilet untuk peserta didik laki-laki dan perempuan.', icon: 'droplets' },
  { name: 'Toilet Guru', total: 3, baik: 1, ringan: 0, sedang: 2, berat: 0, desc: 'Toilet guru dan tenaga kependidikan.', icon: 'droplets' },
  { name: 'Laboratorium IPA', total: 1, baik: 0, ringan: 0, sedang: 1, berat: 0, desc: 'Tempat mengamati, mencoba, dan memahami sains secara langsung.', icon: 'activity' },
  { name: 'Laboratorium Biologi', total: 1, baik: 0, ringan: 0, sedang: 1, berat: 0, desc: 'Ruang praktik untuk mengenal makhluk hidup lebih dekat.', icon: 'book-open' },
  { name: 'Ruang Keterampilan', total: 1, baik: 0, ringan: 0, sedang: 0, berat: 1, desc: 'Wadah mengasah kreativitas dan kecakapan.', icon: 'palette' },
  { name: 'Kantin Sekolah', total: 1, baik: 0, ringan: 0, sedang: 1, berat: 0, desc: 'Kantin sehat untuk warga sekolah.', icon: 'concierge-bell' },
];

/** Indikator kualitas Dapodik (persen) — total keseluruhan 87,82%. */
export type IndicatorRow = { name: string; kelengkapan: number; validitas: number; mutakhir: number };

export const SCHOOL_INDICATORS: IndicatorRow[] = [
  { name: 'Bangunan', kelengkapan: 82.35, validitas: 79.41, mutakhir: 0 },
  { name: 'Tanah', kelengkapan: 100, validitas: 83.33, mutakhir: 0 },
  { name: 'Ruang', kelengkapan: 99.39, validitas: 90.87, mutakhir: 0 },
  { name: 'Sekolah', kelengkapan: 100, validitas: 100, mutakhir: 100 },
  { name: 'Peserta Didik', kelengkapan: 81.03, validitas: 82.89, mutakhir: 52.61 },
  { name: 'PTK', kelengkapan: 84.33, validitas: 86.97, mutakhir: 75.74 },
  { name: 'Rombel', kelengkapan: 100, validitas: 77.59, mutakhir: 100 },
];

export const INDICATOR_TOTAL = 87.82;
export const INDICATOR_COLUMNS = [
  { key: 'kelengkapan', label: 'Kelengkapan', avg: 92.44 },
  { key: 'validitas', label: 'Validitas', avg: 85.86 },
  { key: 'mutakhir', label: 'Mutakhir', avg: 46.91 },
] as const;

/** Teks resmi beranda (tanpa kata "Contoh"). Admin dapat mengganti via CMS. */
export const HERO_TEXT = {
  welcomeTitle: 'Tumbuh, Berkarya, dan Berprestasi di SMP Negeri 1 Amlapura',
  welcomeSubtitle:
    'Sekolah negeri berakreditasi A di jantung Karangasem. Kenali lingkungan belajar kami dan temukan informasi penerimaan murid baru.',
  spmbTitle: 'Mulai Langkah Baru Anda di SMP Negeri 1 Amlapura',
  spmbSubtitle:
    'Jadwal, jalur, kuota, dan persyaratan resmi penerimaan murid baru akan diumumkan di halaman SPMB. Tidak ada informasi yang dikarang.',
  facilityTitle: 'Ruang Belajar yang Mendukung Pertumbuhan',
  facilitySubtitle:
    'Perpustakaan, laboratorium IPA dan Biologi, ruang keterampilan, serta layanan UKS mendampingi belajar setiap hari.',
} as const;

export const WHY_CHOOSE_TEXT = [
  { title: 'Berakreditasi A', desc: 'Sekolah negeri dengan peringkat akreditasi A.' },
  { title: 'Didampingi 43 guru', desc: 'Didukung pula 14 tenaga kependidikan.' },
  { title: 'Belajar bersama', desc: 'Rumah belajar bagi 948 peserta didik dalam 29 rombongan belajar.' },
  { title: 'Ruang untuk mengenal ilmu', desc: 'Tersedia perpustakaan, laboratorium IPA, laboratorium Biologi, dan ruang keterampilan.' },
] as const;

/** Sambutan kepala sekolah — DRAF, terbitkan setelah disetujui beliau. */
export const PRINCIPAL_GREETING_DRAFT =
  'Om Swastyastu. Selamat datang di website SMP Negeri 1 Amlapura. Melalui halaman ini kami ingin membuka pintu bagi orang tua, calon murid, alumni, dan masyarakat untuk mengenal sekolah kami lebih dekat. Kami percaya setiap anak memiliki potensi yang perlu dikenali, didampingi, dan diberi kesempatan untuk berkembang. Mari bersama-sama mewujudkan lingkungan belajar yang aman, ramah, dan bersemangat. Om Santih, Santih, Santih, Om.';

/** Kondisi ruang → warna bar. */
export const CONDITION_COLORS: Record<string, string> = {
  baik: '#2E9E6B',
  ringan: '#E8B923',
  sedang: '#E28B3C',
  berat: '#C0483B',
};

export const CONDITION_LABELS: Record<string, string> = {
  baik: 'Baik',
  ringan: 'Rusak Ringan',
  sedang: 'Rusak Sedang',
  berat: 'Rusak Berat',
};
