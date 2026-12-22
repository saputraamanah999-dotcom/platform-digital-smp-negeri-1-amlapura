/**
 * Helper waktu & sapaan berbasis WITA (Waktu Indonesia Tengah, Asia/Makassar).
 * Dipakai untuk sambutan setelah login (admin/guru/tendik) dan salam dasbor guru.
 */
export function salamWITA(date: Date = new Date()): string {
  let jam = 8;
  try {
    const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Makassar' });
    jam = Number(fmt.format(date));
  } catch {
    /* fallback ke waktu lokal */
    jam = date.getHours();
  }
  if (jam < 11) return 'Selamat pagi';
  if (jam < 15) return 'Selamat siang';
  if (jam < 18.999) return 'Selamat sore';
  return 'Selamat malam';
}

export const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  kepala_sekolah: 'Kepala Sekolah',
  wakasek: 'Wakil Kepala Sekolah',
  operator: 'Operator Sekolah',
  editor: 'Editor / Redaksi',
  guru: 'Guru',
  tendik: 'Tenaga Kependidikan',
  pustakawan: 'Pustakawan',
  ppid: 'PPID',
  siswa: 'Peserta Didik',
  orang_tua: 'Orang Tua / Wali',
  umum: 'Warga Sekolah',
};

export function roleLabel(roles: string[] = [], fallback = 'Warga Sekolah'): string {
  for (const r of roles) if (ROLE_LABELS[r]) return ROLE_LABELS[r];
  return fallback;
}
