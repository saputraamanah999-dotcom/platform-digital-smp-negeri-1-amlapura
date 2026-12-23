-- ============================================================================
-- JALANKAN_INI.sql — PERBAIKAN + FITUR BARU (v5) · SMP Negeri 1 Amlapura
-- Jalankan SATU file ini di Supabase → SQL Editor. Selesai dalam < 30 detik.
--
-- Aman diulang (idempoten) dan TIDAK menghapus/mengubah data yang sudah ada:
--   · create table if not exists / add column if not exists
--   · RLS AKTIF tanpa policy publik (default-deny) — API server memakai
--     kunci rahasia dan memeriksa izin peran di server (model keamanan lama).
--
-- Memperbaiki error yang terjadi di produksi (lihat Prompt Induk §2):
--   PGRST205 — Could not find the table 'public.banners'   → tabel dibuat
--   42703    — column news.reading_time does not exist     → kolom ditambah
--   42703    — column banners.created_at does not exist    → ikut dibuat
--   PGRST205 — tabel fitur baru (ulasan, jajak pendapat, komentar, dst.)
-- ditambahkan agar semua endpoint punya tabel sungguhan, bukan karangan.
-- ============================================================================

-- ============================================================
-- A) PERBAIKAN BUG PRODUKSI
-- ============================================================

-- A1. news.reading_time (dipakai kartu berita & halaman berita)
alter table news add column if not exists reading_time int not null default 2;
alter table news add column if not exists created_by uuid;
create index if not exists news_featured_idx on news (is_featured, published_at desc);

-- A2. banners — tabel untuk Banner & Popup (Admin → CMS → Banner & Popup)
create table if not exists banners (
  id              bigint generated always as identity primary key,
  title           text not null,
  body            text,
  display_type    text not null default 'banner' check (display_type in ('banner','popup','ticker','floating')),
  category        text,
  priority        text not null default 'normal',
  image_url       text,
  alt_text        text,
  cta_label       text,
  cta_url         text,
  color           text,
  device_target   text not null default 'all' check (device_target in ('all','mobile','desktop')),
  page_target     text,
  frequency       text not null default 'once' check (frequency in ('once','daily','always')),
  target_audience text not null default 'publik',
  start_date      date,
  end_date        date,
  status          text not null default 'published' check (status in ('draft','published','archived')),
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists banners_status_idx on banners (status, is_active, created_at desc);

-- ============================================================
-- B) ULASAN & BINTANG SEKOLAH (satu per HP, bisa diedit, batas per IP)
--    Admin → Layanan → Ulasan & Bintang
-- ============================================================
create table if not exists site_reviews (
  id          bigint generated always as identity primary key,
  name        text not null,
  role_label  text,
  rating      int not null check (rating between 1 and 5),
  comment     text not null check (char_length(comment) between 5 and 1000),
  status      text not null default 'pending' check (status in ('pending','published','rejected')),
  ip_hash     text,
  ip_slot     text,
  device_hash text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists site_reviews_status_idx on site_reviews (status, created_at desc);
create index if not exists site_reviews_device_idx on site_reviews (device_hash);
create index if not exists site_reviews_ip_idx on site_reviews (ip_hash, ip_slot);

-- ============================================================
-- C) JAJAK PENDAPAT (satu suara per perangkat, hasil langsung)
--    Admin → Layanan → Jajak Pendapat
-- ============================================================
create table if not exists polls (
  id           bigint generated always as identity primary key,
  question     text not null,
  description  text,
  status       text not null default 'draft' check (status in ('draft','open','closed')),
  start_date   date,
  end_date     date,
  target       text not null default 'publik',
  is_published boolean not null default true,
  created_by   uuid,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists polls_status_idx on polls (status, is_published, created_at desc);

create table if not exists poll_options (
  id         bigint generated always as identity primary key,
  poll_id    bigint not null references polls(id) on delete cascade,
  label      text not null,
  sort_order int not null default 0
);
create index if not exists poll_options_poll_idx on poll_options (poll_id, sort_order);

create table if not exists poll_votes (
  id          bigint generated always as identity primary key,
  poll_id     bigint not null references polls(id) on delete cascade,
  option_id   bigint not null references poll_options(id) on delete cascade,
  device_hash text not null,
  ip_hash     text,
  ip_slot     text,
  created_at  timestamptz not null default now()
);
create index if not exists poll_votes_unique_idx on poll_votes (poll_id, device_hash);

-- ============================================================
-- D) KOMENTAR BERITA & REAKSI MADING (moderasi + filter kata kasar)
--    Admin → Layanan → Komentar
-- ============================================================
create table if not exists comments (
  id            bigint generated always as identity primary key,
  news_id       bigint not null references news(id) on delete cascade,
  author_name   text not null,
  body          text not null check (char_length(body) between 2 and 1200),
  status        text not null default 'pending' check (status in ('pending','published','rejected','flagged')),
  ip_hash       text,
  device_hash   text,
  flagged_count int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists comments_news_idx on comments (news_id, status, created_at desc);
create index if not exists comments_status_idx on comments (status, created_at desc);

create table if not exists reactions (
  id          bigint generated always as identity primary key,
  work_id     bigint not null references student_works(id) on delete cascade,
  kind        text not null check (kind in ('like','clap','wow','inspired')),
  device_hash text not null,
  created_at  timestamptz not null default now()
);
create index if not exists reactions_work_idx on reactions (work_id, kind);
create index if not exists reactions_device_idx on reactions (work_id, device_hash);

-- ============================================================
-- E) BARANG HILANG & TEMUAN (kontak TIDAK tampil publik; klaim lewat admin)
--    Admin → Layanan → Barang Hilang
-- ============================================================
create table if not exists lost_items (
  id               bigint generated always as identity primary key,
  title            text not null,
  description      text,
  photo_url        text,
  location         text,
  status           text not null default 'lost' check (status in ('lost','found','returned','closed')),
  item_date        date,
  reporter_name    text,
  reporter_contact text,
  claimed_by       text,
  is_published     boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists lost_items_status_idx on lost_items (status, created_at desc);

-- ============================================================
-- F) DIREKTORI ALUMNI (tampil setelah diverifikasi admin)
--    Admin → Komunitas → Alumni
-- ============================================================
create table if not exists alumni (
  id              bigint generated always as identity primary key,
  full_name       text not null,
  graduation_year text,
  class_name      text,
  education       text,
  occupation      text,
  email           text,
  phone           text,
  photo_url       text,
  story           text,
  status          text not null default 'pending' check (status in ('pending','verified','rejected')),
  consent         boolean not null default false,
  is_public       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists alumni_status_idx on alumni (status, is_public, created_at desc);

-- ============================================================
-- G) BUKU KEGIATAN EKSKUL (minat siswa, presensi pembina, rekap)
--    Admin → Akademik → Buku Ekskul
-- ============================================================
create table if not exists extracurricular_members (
  id           bigint generated always as identity primary key,
  program_id   bigint not null references programs(id) on delete cascade,
  student_name text not null,
  class_name   text,
  status       text not null default 'pending' check (status in ('pending','active','left')),
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists excul_members_program_idx on extracurricular_members (program_id, status);

create table if not exists activity_logs (
  id          bigint generated always as identity primary key,
  program_id  bigint not null references programs(id) on delete cascade,
  member_id   bigint references extracurricular_members(id) on delete set null,
  date        date not null,
  activity    text not null,
  attendees   int not null default 0,
  coach_name  text,
  note        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists activity_logs_program_idx on activity_logs (program_id, date desc);

-- ============================================================
-- H) RESERVASI KONSULTASI BK (privat; hanya petugas berwenang)
--    Admin → Layanan → Konsultasi BK
-- ============================================================
create table if not exists counseling_slots (
  id             bigint generated always as identity primary key,
  date           date not null,
  start_time     text not null,
  end_time       text,
  counselor_name text,
  location       text,
  is_open        boolean not null default true,
  notes          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists counseling_slots_date_idx on counseling_slots (date, is_open);

create table if not exists counseling_bookings (
  id             bigint generated always as identity primary key,
  slot_id        bigint not null references counseling_slots(id) on delete cascade,
  requester_name text not null,
  contact        text,
  topic          text,
  message        text,
  status         text not null default 'pending' check (status in ('pending','confirmed','done','cancelled')),
  is_private     boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists counseling_bookings_status_idx on counseling_bookings (status, created_at desc);

-- ============================================================
-- I) NOTIFIKASI & PWA — langganan push (izin eksplisit pengguna)
-- ============================================================
create table if not exists push_subscriptions (
  id          bigint generated always as identity primary key,
  endpoint    text not null unique,
  keys        jsonb,
  user_agent  text,
  device_hash text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ============================================================
-- J) KEAMANAN: RLS AKTIF (default-deny) untuk SEMUA tabel baru
--    Anon key tidak bisa baca/menulis langsung; API memakai service role.
-- ============================================================
do $$
declare t text;
begin
  foreach t in array array[
    'banners','site_reviews','polls','poll_options','poll_votes',
    'comments','reactions','lost_items','alumni',
    'extracurricular_members','activity_logs',
    'counseling_slots','counseling_bookings','push_subscriptions'
  ] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

-- ============================================================
-- K) Segarkan schema cache PostgREST agar tabel baru langsung dikenal
-- ============================================================
notify pgrst, 'reload schema';

-- Selesai. Cek: SELECT table_name FROM information_schema.tables
-- WHERE table_schema='public' AND table_name IN ('banners','site_reviews','polls','comments','lost_items','alumni');
