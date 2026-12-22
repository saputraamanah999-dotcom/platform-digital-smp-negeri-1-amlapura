-- ============================================================================
-- 01_skema.sql — Skema Data Sekolah (Dapodik) untuk Platform Digital
-- SMP Negeri 1 Amlapura.  v4.0 · 2026-12-22
--
-- Cara pakai: jalankan di SQL Editor Supabase (Stack project ini: Supabase /
-- PostgreSQL). Urutan: 01_skema.sql → 02_data_dan_akses.sql.
-- Tabel school_* TAMBAHAN — tidak mengubah tabel lama, tidak menghapus data.
-- ============================================================================

-- 1) Profil sekolah (satu baris, cocokkan NPSN dengan sekolah)
create table if not exists school_profile (
  npsn                  text primary key,
  nama                  text not null,
  jenjang               text,
  status                text,
  akreditasi            text,
  kepala_sekolah        text,
  kepemilikan           text,
  sk_pendirian          text,
  sk_izin_operasional   text,
  alamat                text,
  lat                   numeric(9,6),
  lng                   numeric(9,6),
  telepon               text,
  email                 text,
  whatsapp              text,
  foto_kepsek_url       text,
  listrik               text,
  internet              text,
  bosp                  text,
  updated_at            timestamptz not null default now()
);

-- 2) Statistik peserta didik & PTK (riwayat per kiriman, sumber dapodik/manual)
create table if not exists school_stats (
  id            bigint generated always as identity primary key,
  semester      text not null,
  siswa_l       int not null check (siswa_l >= 0),
  siswa_p       int not null check (siswa_p >= 0),
  rombel        int not null check (rombel >= 0),
  guru          int not null check (guru >= 0),
  tendik        int not null check (tendik >= 0),
  sumber        text not null check (sumber in ('dapodik','manual')),
  dibuat_pada   timestamptz not null default now()
);
create index if not exists school_stats_recent on school_stats (dibuat_pada desc);

-- 3) Sarana & kondisi ruang (foto_urls = JSON array string URL publik)
create table if not exists school_facilities (
  id          bigint generated always as identity primary key,
  nama        text unique not null,
  jumlah      int not null default 1 check (jumlah >= 0),
  baik        int not null default 0 check (baik >= 0),
  ringan      int not null default 0 check (ringan >= 0),
  sedang      int not null default 0 check (sedang >= 0),
  berat       int not null default 0 check (berat >= 0),
  deskripsi   text,
  foto_urls   text,
  urutan      int not null default 0,
  tampil      boolean not null default true,
  updated_at  timestamptz not null default now()
);
-- Validasi: jumlah per kondisi tidak boleh melebihi total ruang.
alter table school_facilities
  add constraint facilities_condition_sum
  check (baik + ringan + sedang + berat <= jumlah) not valid;
alter table school_facilities validate constraint facilities_condition_sum;

-- 4) Indikator kualitas Dapodik per entitas (0–100 persen)
create table if not exists school_indicators (
  id            bigint generated always as identity primary key,
  nama          text unique not null,
  kelengkapan   numeric(5,2) not null default 0 check (kelengkapan between 0 and 100),
  validitas     numeric(5,2) not null default 0 check (validitas between 0 and 100),
  mutakhir      numeric(5,2) not null default 0 check (mutakhir between 0 and 100),
  urutan        int not null default 0,
  updated_at    timestamptz not null default now()
);

-- 5) Tampilan statistik aktif mengikuti saklar sumber angka (site_settings
--    key "school_stats_mode": 'auto' | 'manual'). Security invoker supaya
--    tetap menghormati RLS.
create or replace view school_stats_active with (security_invoker = on) as
select s.*
from school_stats s
cross join (select coalesce(
              (select value from site_settings where key = 'school_stats_mode'),
              'auto') as stats_mode) c
where (c.stats_mode = 'auto' and s.sumber = 'dapodik')
   or (c.stats_mode = 'manual')
order by s.dibuat_pada desc
limit 1;

-- 6) Kunci konfigurasi di site_settings (tabel key-value yang sudah ada).
insert into site_settings (key, value) values
  ('school_stats_mode', 'auto'),
  ('school_sync_last', null)
on conflict (key) do nothing;
