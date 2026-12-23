-- ============================================================================
-- 03_fitur_brand_peta.sql — Tambahan fitur Brand, Peta, Media Sosial
-- SMP Negeri 1 Amlapura.  v4.2 · 2026-12-23
--
-- Cara pakai: jalankan di SQL Editor Supabase SETELAH 01_skema.sql dan
-- 02_data_dan_akses.sql. Semua perintah idempoten (aman dijalankan ulang,
-- tidak menghapus atau mengubah data lama).
-- ============================================================================

-- 1) Kunci pengaturan baru di site_settings (tabel key-value yang sudah ada).
--    Nilai kosong berarti fitur tersembunyi sampai admin mengisinya di
--    Admin → Brand Sekolah.
insert into site_settings (key, value, label, description, group_name) values
  ('map_lat',   '-8.4336',  'Koordinat Latitude',  'Peta lokasi sekolah di beranda & Kontak (awal Dapodik: -8.4336).', 'kontak'),
  ('map_lng',   '115.6114', 'Koordinat Longitude', 'Peta lokasi sekolah di beranda & Kontak (awal Dapodik: 115.6114).', 'kontak'),
  ('brand_primary_color', '', 'Warna Utama Brand', 'Warna aksen situs (hex #RRGGBB). Kosong = pakai emas bawaan.', 'identitas'),
  ('brand_primary_color_enabled', 'true', 'Terapkan Warna Utama', 'true = warna utama dipakai di seluruh situs.', 'identitas'),
  ('social_order', 'instagram,facebook,youtube,tiktok,x_twitter', 'Urutan Media Sosial', 'Urutan tampil ikon media sosial, dipisah koma.', 'sosial'),
  ('social_hidden', '', 'Media Sosial Disembunyikan', 'Kunci akun yang disembunyikan, dipisah koma (mis. tiktok,x).', 'sosial'),
  ('tiktok', '', 'TikTok', 'URL resmi TikTok sekolah (https).', 'sosial'),
  ('x_twitter', '', 'X (Twitter)', 'URL resmi X/Twitter sekolah (https).', 'sosial')
on conflict (key) do nothing;

-- 2) Bucket Storage Supabase (idempoten).
--    - Gambar: hanya JPG, maksimal 5 MB (sesuai kebijakan keamanan unggahan).
--    - private-attachments: berkas SPMB/pengaduan — PRIVAT, hanya dibuka
--      petugas lewat tautan bertanda tangan dari API.
--    Catatan: bucket berikut sudah dibuat via Storage API pada 2026-12-23;
--      perintah ini tetap disertakan agar setup dari nol tetap lengkap.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('public-school-assets', 'public-school-assets', true, 5242880, array['image/jpeg']),
  ('public-news-media',    'public-news-media',    true, 5242880, array['image/jpeg']),
  ('public-documents',     'public-documents',     true, 3145728, array['application/pdf']),
  ('private-attachments',  'private-attachments',  false, 5242880,
     array['image/jpeg','application/pdf','application/msword',
           'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
           'application/vnd.ms-excel',
           'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
           'text/plain'])
on conflict (id) do nothing;

-- 3) Kebijakan baca publik untuk bucket publik (idempoten).
--    Penulisan TIDAK dibuka ke publik: semua unggahan lewat /api/upload yang
--    memeriksa izin petugas, tipe berkas, ukuran, dan isi berkas di server.
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and policyname = 'publik_baca_aset_sekolah') then
    create policy publik_baca_aset_sekolah on storage.objects for select
      to anon, authenticated
      using (bucket_id in ('public-school-assets', 'public-news-media', 'public-documents'));
  end if;
end $$;

-- Selesai. Petunjuk diunggah logo: Admin → Brand Sekolah → Logo & Identitas.
