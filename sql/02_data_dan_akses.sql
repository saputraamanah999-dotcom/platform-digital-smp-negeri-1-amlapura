-- ============================================================================
-- 02_data_dan_akses.sql — Isi awal data resmi Dapodik + kebijakan RLS.
-- Sumber: laman Data Pokok Pendidikan (Dapodik) Kemendikdasmen,
-- Semester Ganjil 2026/2027, diperbarui 21 Desember 2026.
--
-- Jalankan SETELAH 01_skema.sql. Aman diulang (idempotent).
-- Catatan kejujuran: tanggal SK Pendirian di Dapodik tertulis 1970-01-01
-- (keliru) sehingga tanggal tersebut tidak diisi dan tidak ditampilkan.
-- ============================================================================

-- 1) Profil sekolah
insert into school_profile
  (npsn, nama, jenjang, status, akreditasi, kepala_sekolah, kepemilikan,
   sk_pendirian, sk_izin_operasional, alamat, lat, lng, telepon, email,
   whatsapp, listrik, internet, bosp)
values
  ('50102776', 'SMP Negeri 1 Amlapura', 'SMP', 'Negeri', 'A',
   'I Gusti Bagus Putra', 'Pemerintah Daerah',
   '5145/B/III/1956',
   'Peraturan Bupati Karangasem Nomor 4 Tahun 2026 (17-03-2026)',
   'Jl. Ngurah Rai Amlapura, Susuan, Kec. Karangasem, Kab. Karangasem, Bali 80811',
   -8.4336, 115.6114, '(0363) 21288', 'info@smpn1amlapura.sch.id',
   '', 'PLN, 13.200 VA', 'Telkomsel, wireless dedicated, 15 Mbps', 'Ya')
on conflict (npsn) do nothing;

-- 2) Statistik resmi awal (peserta didik 948 = 457 L + 491 P; PTK 57 = 43 guru + 14 tendik)
insert into school_stats (semester, siswa_l, siswa_p, rombel, guru, tendik, sumber)
select 'Ganjil 2026/2027', 457, 491, 29, 43, 14, 'manual'
where not exists (select 1 from school_stats);

-- 3) Sarana & kondisi ruang (12 ruang sesuai Dapodik)
insert into school_facilities (nama, jumlah, baik, ringan, sedang, berat, deskripsi, urutan) values
 ('Ruang Kelas',             18, 0, 5, 10, 3, 'Tempat murid belajar, berdiskusi, dan bertumbuh bersama.', 1),
 ('Perpustakaan',             1, 0, 1, 0, 0, 'Ruang membaca dan mencari sumber pengetahuan.', 2),
 ('Ruang Kepala Sekolah',     1, 0, 0, 0, 1, 'Ruang kerja dan layanan kepala sekolah.', 3),
 ('Ruang Guru',               1, 0, 1, 0, 0, 'Ruang kerja guru dan tempat bimbingan murid.', 4),
 ('Ruang Tata Usaha',         1, 0, 0, 1, 0, 'Layanan administrasi sekolah.', 5),
 ('Ruang UKS',                1, 1, 0, 0, 0, 'Layanan kesehatan sekolah bagi warga sekolah.', 6),
 ('Toilet Siswa',             4, 2, 0, 2, 0, 'Toilet untuk peserta didik laki-laki dan perempuan.', 7),
 ('Toilet Guru',              3, 1, 0, 2, 0, 'Toilet guru dan tenaga kependidikan.', 8),
 ('Laboratorium IPA',         1, 0, 0, 1, 0, 'Tempat mengamati, mencoba, dan memahami sains secara langsung.', 9),
 ('Laboratorium Biologi',     1, 0, 0, 1, 0, 'Ruang praktik untuk mengenal makhluk hidup lebih dekat.', 10),
 ('Ruang Keterampilan',       1, 0, 0, 0, 1, 'Wadah mengasah kreativitas dan kecakapan.', 11),
 ('Kantin Sekolah',           1, 0, 0, 1, 0, 'Kantin sehat untuk warga sekolah.', 12)
on conflict (nama) do nothing;

-- 4) Indikator kualitas Dapodik (total keseluruhan 87,82%)
insert into school_indicators (nama, kelengkapan, validitas, mutakhir, urutan) values
 ('Bangunan',       82.35, 79.41,  0.00, 1),
 ('Tanah',         100.00, 83.33,  0.00, 2),
 ('Ruang',          99.39, 90.87,  0.00, 3),
 ('Sekolah',       100.00, 100.00, 100.00, 4),
 ('Peserta Didik',  81.03, 82.89, 52.61, 5),
 ('PTK',            84.33, 86.97, 75.74, 6),
 ('Rombel',        100.00, 77.59, 100.00, 7)
on conflict (nama) do nothing;

-- 5) Keamanan: publik hanya MEMBACA; penulisan hanya oleh admin/staf
--    yang sudah diaudit lewat API Vercel (service role di server) —
--    klien anonim tidak boleh menulis.
alter table school_profile    enable row level security;
alter table school_stats      enable row level security;
alter table school_facilities enable row level security;
alter table school_indicators enable row level security;

do $$
declare t text;
begin
  foreach t in array array['school_profile', 'school_stats', 'school_facilities', 'school_indicators'] loop
    execute format('drop policy if exists baca_publik on %I', t);
    execute format('create policy baca_publik on %I for select using (true)', t);
    -- Tidak ada policy INSERT/UPDATE/DELETE untuk anon/authenticated:
    -- default-deny. Penulisan hanya lewat API server (service role).
  end loop;
end $$;

-- 6) (Opsional) Jika proyek menulis dari klien dengan JWT ber-peran admin,
--    aktifkan policy di bawah lalu sesuaikan cara proyek menyimpan peran.
-- do $$
-- declare t text;
-- begin
--   foreach t in array array['school_profile','school_stats','school_facilities','school_indicators'] loop
--     execute format($p$create policy tulis_admin on %I for all
--       using ((auth.jwt()->'app_metadata'->>'role') = 'admin')
--       with check ((auth.jwt()->'app_metadata'->>'role') = 'admin')$p$, t);
--   end loop;
-- end $$;
