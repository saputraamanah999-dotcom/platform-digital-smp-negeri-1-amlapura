-- ============================================================================
-- 00_skema_inti.sql — SKEMA INTI PLATFORM DIGITAL SMP NEGERI 1 AMLAPURA
-- v4.2 · 2026-12-23
--
-- PENTING — urutan menjalankan di Supabase SQL Editor:
--   00_skema_inti.sql  →  01_skema.sql  →  02_data_dan_akses.sql  →  03_fitur_brand_peta.sql
--
-- File ini membuat SEMUA tabel yang dipakai aplikasi (CMS, layanan publik,
-- akademik, portal, perpustakaan, operasional, analytics) beserta indeks dan
-- kebijakan RLS. Idempoten: aman dijalankan ulang, tidak menghapus data.
--
-- Model keamanan: Row Level Security AKTIF dengan DEFAULT-DENY (tanpa policy
-- baca/tulis publik). Seluruh akses data berjalan melalui API server
-- (Vercel Functions) yang memakai kunci rahasia (service role) dan memeriksa
-- izin pengguna di server. Klien (anon key) TIDAK bisa membaca/menulis tabel
-- apa pun langsung — kecuali lewat Supabase Auth.
-- ============================================================================

-- ============================================================
-- 1) SISTEM: profil, peran, izin, pengaturan, audit
-- ============================================================

create table if not exists profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null default '',
  full_name   text not null default 'Pengguna',
  role        text not null default 'pengunjung',
  avatar_url  text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists user_roles (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       text not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
create index if not exists user_roles_user_idx on user_roles (user_id);

create table if not exists role_permissions (
  id         bigint generated always as identity primary key,
  role       text not null,
  permission text not null,
  unique (role, permission)
);

create table if not exists site_settings (
  id          bigint generated always as identity primary key,
  key         text not null unique,
  value       text,
  label       text,
  description text,
  group_name  text,
  is_locked   boolean not null default false,
  updated_at  timestamptz not null default now()
);

create table if not exists audit_logs (
  id         bigint generated always as identity primary key,
  user_id    uuid,
  user_email text,
  action     text not null,
  resource   text,
  resource_id text,
  details    jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_recent on audit_logs (created_at desc);

create table if not exists notifications (
  id         bigint generated always as identity primary key,
  user_id    uuid not null,
  title      text not null,
  message    text,
  type       text,
  link       text,
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on notifications (user_id, is_read);

-- ============================================================
-- 2) ANALYTICS (first-party, privacy-aware)
-- ============================================================

create table if not exists analytics_events (
  id           bigint generated always as identity primary key,
  event_type   text not null,
  path         text not null default '/',
  referrer     text,
  session_id   text,
  device       text,
  browser      text,
  os           text,
  screen_class text,
  utm_source   text,
  utm_medium   text,
  utm_campaign text,
  search_term  text,
  meta         jsonb,
  is_internal  boolean not null default false,
  created_at   timestamptz not null default now()
);
create index if not exists analytics_events_created_idx on analytics_events (created_at desc);
create index if not exists analytics_events_type_idx on analytics_events (event_type, created_at desc);

create table if not exists analytics_daily (
  id              bigint generated always as identity primary key,
  date            date not null,
  page_views      int not null default 0,
  sessions        int not null default 0,
  unique_visitors int not null default 0,
  updated_at      timestamptz not null default now()
);
create index if not exists analytics_daily_date_idx on analytics_daily (date desc);

-- ============================================================
-- 3) KONTEN: halaman, berita, pengumuman, agenda, galeri, dll.
-- ============================================================

create table if not exists pages (
  id               bigint generated always as identity primary key,
  slug             text not null unique,
  title            text not null,
  subtitle         text,
  body             text,
  cover_url        text,
  meta_title       text,
  meta_description text,
  is_published     boolean not null default false,
  show_in_menu     boolean not null default false,
  is_placeholder   boolean not null default false,
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists news_categories (
  id   bigint generated always as identity primary key,
  name text not null,
  slug text not null unique,
  color text,
  created_at timestamptz not null default now()
);

create table if not exists news (
  id               bigint generated always as identity primary key,
  title            text not null,
  slug             text not null unique,
  excerpt          text,
  body             text,
  cover_url        text,
  category_id      int references news_categories(id) on delete set null,
  tags             text,
  author_name      text,
  editor_name      text,
  source           text,
  status           text not null default 'draft',
  published_at     timestamptz,
  scheduled_at     timestamptz,
  is_featured      boolean not null default false,
  is_placeholder   boolean not null default false,
  meta_title       text,
  meta_description text,
  views            int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists news_status_idx on news (status, published_at desc);

create table if not exists announcements (
  id              bigint generated always as identity primary key,
  title           text not null,
  body            text,
  category        text,
  priority        text,
  cta_label       text,
  cta_url         text,
  target_audience text,
  start_date      date,
  end_date        date,
  status          text not null default 'draft',
  is_banner       boolean not null default false,
  created_by      text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists agendas (
  id          bigint generated always as identity primary key,
  title       text not null,
  slug        text not null unique,
  description text,
  category    text,
  start_at    timestamptz,
  end_at      timestamptz,
  location    text,
  organizer   text,
  audience    text,
  poster_url  text,
  status      text,
  is_published boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists hero_slides (
  id          bigint generated always as identity primary key,
  title       text not null,
  subtitle    text,
  image_url   text,
  alt_text    text,
  cta_label   text,
  cta_url     text,
  sort_order  int not null default 0,
  is_published boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists videos (
  id            bigint generated always as identity primary key,
  title         text not null,
  description   text,
  url           text not null,
  platform      text,
  thumbnail_url text,
  category      text,
  duration      text,
  sort_order    int not null default 0,
  is_published  boolean not null default false,
  created_at    timestamptz not null default now()
);

create table if not exists posters (
  id           bigint generated always as identity primary key,
  title        text not null,
  category     text,
  description  text,
  image_url    text,
  sort_order   int not null default 0,
  is_published boolean not null default false,
  created_at   timestamptz not null default now()
);

create table if not exists galleries (
  id           bigint generated always as identity primary key,
  title        text not null,
  slug         text not null unique,
  description  text,
  category     text,
  cover_url    text,
  event_date   text,
  location     text,
  photographer text,
  is_published boolean not null default false,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);

create table if not exists gallery_items (
  id         bigint generated always as identity primary key,
  gallery_id int not null references galleries(id) on delete cascade,
  media_url  text not null,
  caption    text,
  alt_text   text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists gallery_items_gallery_idx on gallery_items (gallery_id);

create table if not exists documents (
  id             bigint generated always as identity primary key,
  title          text not null,
  description    text,
  category       text,
  file_url       text not null,
  file_size      text,
  file_type      text,
  version        text,
  download_count int not null default 0,
  is_published   boolean not null default false,
  created_at     timestamptz not null default now()
);

create table if not exists links (
  id          bigint generated always as identity primary key,
  label       text not null,
  url         text not null,
  category    text,
  icon        text,
  sort_order  int not null default 0,
  is_published boolean not null default false,
  checked_at  date,
  created_at  timestamptz not null default now()
);

create table if not exists faqs (
  id          bigint generated always as identity primary key,
  question    text not null,
  answer      text not null,
  category    text,
  sort_order  int not null default 0,
  is_published boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists services (
  id           bigint generated always as identity primary key,
  name         text not null,
  slug         text not null unique,
  description  text,
  requirements text,
  flow         text,
  duration     text,
  cost         text,
  contact      text,
  icon         text,
  is_published boolean not null default false,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);

create table if not exists navigation_menus (
  id         bigint generated always as identity primary key,
  label      text not null,
  url        text not null,
  parent_id  int references navigation_menus(id) on delete cascade,
  icon       text,
  sort_order int not null default 0,
  target     text,
  is_visible boolean not null default true,
  is_system  boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 4) PROFIL SEKOLAH (CMS)
-- ============================================================

create table if not exists teachers (
  id          bigint generated always as identity primary key,
  full_name   text not null,
  nip         text,
  position    text,
  subject     text,
  category    text,
  bio         text,
  education   text,
  email       text,
  photo_url   text,
  is_published boolean not null default false,
  sort_order  int not null default 0,
  profile_id  uuid references profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);

create table if not exists facilities (
  id           bigint generated always as identity primary key,
  name         text not null,
  description  text,
  category     text,
  image_url    text,
  capacity     text,
  condition    text,
  sort_order   int not null default 0,
  is_published boolean not null default false,
  created_at   timestamptz not null default now()
);

create table if not exists programs (
  id           bigint generated always as identity primary key,
  title        text not null,
  slug         text not null unique,
  category     text,
  description  text,
  coach        text,
  schedule     text,
  location     text,
  image_url    text,
  is_published boolean not null default false,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);

create table if not exists achievements (
  id           bigint generated always as identity primary key,
  title        text not null,
  level        text,
  category     text,
  date         text,
  result       text,
  participants text,
  description  text,
  image_url    text,
  is_published boolean not null default false,
  created_at   timestamptz not null default now()
);

create table if not exists partners (
  id           bigint generated always as identity primary key,
  name         text not null,
  type         text,
  description  text,
  logo_url     text,
  website_url  text,
  is_published boolean not null default false,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);

-- ============================================================
-- 5) OSIS
-- ============================================================

create table if not exists osis_candidates (
  id           bigint generated always as identity primary key,
  name         text not null,
  class_name   text,
  serial_no    int not null default 0,
  photo_url    text,
  vision       text,
  mission      text,
  sort_order   int not null default 0,
  is_active    boolean not null default true,
  is_published boolean not null default false,
  created_at   timestamptz not null default now()
);

create table if not exists osis_officials (
  id           bigint generated always as identity primary key,
  position     text not null,
  name         text not null,
  class_name   text,
  photo_url    text,
  period       text,
  sort_order   int not null default 0,
  is_published boolean not null default false,
  created_at   timestamptz not null default now()
);

-- ============================================================
-- 6) LAYANAN PUBLIK: PPID, live, mading, pengaduan, dll.
-- ============================================================

create table if not exists public_information (
  id           bigint generated always as identity primary key,
  title        text not null,
  category     text,
  description  text,
  file_url     text,
  year         text,
  is_published boolean not null default false,
  created_at   timestamptz not null default now()
);

create table if not exists livestreams (
  id           bigint generated always as identity primary key,
  title        text not null,
  description  text,
  platform     text,
  embed_url    text,
  poster_url   text,
  scheduled_at timestamptz,
  status       text,
  is_published boolean not null default false,
  created_at   timestamptz not null default now()
);

create table if not exists work_categories (
  id   bigint generated always as identity primary key,
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists student_works (
  id              bigint generated always as identity primary key,
  title           text not null,
  slug            text not null unique,
  category_id     int references work_categories(id) on delete set null,
  description     text,
  content         text,
  author_name     text,
  author_class    text,
  file_path       text,
  file_url        text,
  allow_publish   boolean not null default true,
  status          text not null default 'pending',
  moderator_notes text,
  is_featured     boolean not null default false,
  views           int not null default 0,
  published_at    timestamptz,
  created_at      timestamptz not null default now()
);
create index if not exists student_works_status_idx on student_works (status, created_at desc);

create table if not exists moderation_logs (
  id             bigint generated always as identity primary key,
  work_id        bigint references student_works(id) on delete cascade,
  action         text not null,
  moderator_id   uuid,
  moderator_email text,
  notes          text,
  created_at     timestamptz not null default now()
);

create table if not exists complaints (
  id              bigint generated always as identity primary key,
  ticket_code     text not null unique,
  title           text not null,
  category        text,
  description     text,
  attachment_path text,
  reporter_name   text,
  reporter_contact text,
  is_anonymous    boolean not null default false,
  consent         boolean not null default true,
  status          text not null default 'received',
  assigned_to     text,
  internal_notes  text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists complaints_status_idx on complaints (status, created_at desc);

create table if not exists complaint_messages (
  id           bigint generated always as identity primary key,
  complaint_id bigint not null references complaints(id) on delete cascade,
  sender       text not null,
  message      text not null,
  created_at   timestamptz not null default now()
);
create index if not exists complaint_messages_thread_idx on complaint_messages (complaint_id, created_at);

create table if not exists guestbook_entries (
  id          bigint generated always as identity primary key,
  name        text not null,
  organization text,
  purpose     text,
  message     text not null,
  consent     boolean not null default true,
  status      text not null default 'pending',
  created_at  timestamptz not null default now()
);

create table if not exists contact_messages (
  id         bigint generated always as identity primary key,
  name       text not null,
  email      text,
  subject    text not null,
  message    text not null,
  status     text not null default 'new',
  created_at timestamptz not null default now()
);

create table if not exists information_requests (
  id               bigint generated always as identity primary key,
  request_code     text not null unique,
  applicant_name   text not null,
  contact          text,
  information_needed text not null,
  purpose          text,
  response         text,
  status           text not null default 'received',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists letter_requests (
  id            bigint generated always as identity primary key,
  request_code  text not null unique,
  applicant_name text not null,
  contact       text,
  letter_type   text not null,
  purpose       text,
  status        text not null default 'submitted',
  notes         text,
  result_url    text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists satisfaction_surveys (
  id           bigint generated always as identity primary key,
  service_type text not null,
  ticket_code  text,
  rating       int not null check (rating between 1 and 5),
  comment      text,
  created_at   timestamptz not null default now()
);

-- ============================================================
-- 7) SPMB / PPDB
-- ============================================================

create table if not exists ppdb_registrations (
  id              bigint generated always as identity primary key,
  registration_no text not null unique,
  full_name       text not null,
  nisn            text,
  gender          text,
  birth_place     text,
  birth_date      text,
  school_origin   text,
  parent_name     text,
  parent_phone    text,
  address         text,
  pathway         text not null default 'Reguler',
  status          text not null default 'submitted',
  notes           text,
  user_id         uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists ppdb_status_idx on ppdb_registrations (status, created_at desc);

create table if not exists ppdb_documents (
  id              bigint generated always as identity primary key,
  registration_id bigint not null references ppdb_registrations(id) on delete cascade,
  doc_type        text not null default 'Dokumen',
  file_name       text,
  file_path       text not null,
  created_at      timestamptz not null default now()
);
create index if not exists ppdb_documents_reg_idx on ppdb_documents (registration_id);

-- ============================================================
-- 8) PERPUSTAKAAN
-- ============================================================

create table if not exists book_categories (
  id   bigint generated always as identity primary key,
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists books (
  id              bigint generated always as identity primary key,
  title           text not null,
  author          text,
  publisher       text,
  year            text,
  isbn            text,
  category_id     int references book_categories(id) on delete set null,
  cover_url       text,
  language        text,
  summary         text,
  shelf           text,
  inventory_code  text,
  total_copies    int not null default 0,
  available_copies int not null default 0,
  is_published    boolean not null default false,
  created_at      timestamptz not null default now()
);

create table if not exists book_digital (
  id        bigint generated always as identity primary key,
  book_id   bigint not null references books(id) on delete cascade,
  label     text not null,
  file_url  text not null,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists loans (
  id            bigint generated always as identity primary key,
  book_id       bigint not null references books(id) on delete cascade,
  borrower_id   uuid references auth.users(id) on delete set null,
  borrower_name text not null,
  borrowed_at   timestamptz not null default now(),
  due_at        date,
  returned_at   timestamptz,
  status        text not null default 'borrowed',
  notes         text,
  created_by    text,
  created_at    timestamptz not null default now()
);
create index if not exists loans_status_idx on loans (status, created_at desc);

create table if not exists reservations (
  id            bigint generated always as identity primary key,
  book_id       bigint not null references books(id) on delete cascade,
  borrower_id   uuid references auth.users(id) on delete set null,
  borrower_name text not null,
  status        text not null default 'pending',
  notes         text,
  created_at    timestamptz not null default now()
);

-- ============================================================
-- 9) AKADEMIK & PORTAL
-- ============================================================

create table if not exists academic_years (
  id        bigint generated always as identity primary key,
  name      text not null,
  start_date text,
  end_date  text,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists classes (
  id                    bigint generated always as identity primary key,
  name                  text not null,
  grade                 text,
  academic_year_id      int references academic_years(id) on delete set null,
  homeroom_teacher_id   uuid references profiles(id) on delete set null,
  homeroom_teacher_name text,
  capacity              int,
  created_at            timestamptz not null default now()
);

create table if not exists subjects (
  id       bigint generated always as identity primary key,
  name     text not null,
  code     text,
  category text,
  created_at timestamptz not null default now()
);

create table if not exists schedules (
  id           bigint generated always as identity primary key,
  class_id     bigint not null references classes(id) on delete cascade,
  subject_id   bigint not null references subjects(id) on delete cascade,
  teacher_id   uuid references profiles(id) on delete set null,
  teacher_name text,
  day          text not null,
  start_time   text not null,
  end_time     text not null,
  room         text,
  created_at   timestamptz not null default now()
);
create index if not exists schedules_class_idx on schedules (class_id, day);

create table if not exists students (
  id             bigint generated always as identity primary key,
  user_id        uuid references auth.users(id) on delete set null,
  nis            text,
  nisn           text,
  full_name      text not null,
  gender         text,
  class_id       int references classes(id) on delete set null,
  guardian_name  text,
  guardian_phone text,
  status         text not null default 'active',
  created_at     timestamptz not null default now()
);
create index if not exists students_class_idx on students (class_id);

create table if not exists guardian_students (
  id              bigint generated always as identity primary key,
  guardian_user_id uuid not null references auth.users(id) on delete cascade,
  student_id      bigint not null references students(id) on delete cascade,
  relation        text,
  is_verified     boolean not null default false,
  created_at      timestamptz not null default now()
);
create index if not exists guardian_students_guardian_idx on guardian_students (guardian_user_id);

create table if not exists student_points (
  id         bigint generated always as identity primary key,
  student_id bigint not null references students(id) on delete cascade,
  type       text not null default 'prestasi',
  title      text not null,
  points     int not null default 0,
  date       text,
  note       text,
  recorded_by text,
  created_at timestamptz not null default now()
);

create table if not exists permission_requests (
  id             bigint generated always as identity primary key,
  student_id     bigint references students(id) on delete cascade,
  type           text,
  reason         text,
  attachment_path text,
  start_date     text,
  end_date       text,
  status         text not null default 'pending',
  review_note    text,
  reviewed_by    text,
  submitted_by   uuid references auth.users(id) on delete set null,
  submitted_role text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists assignments (
  id             bigint generated always as identity primary key,
  class_id       bigint not null references classes(id) on delete cascade,
  subject_id     bigint not null references subjects(id) on delete cascade,
  teacher_id     uuid references profiles(id) on delete set null,
  teacher_name   text,
  title          text not null,
  description    text,
  attachment_url text,
  due_at         timestamptz,
  max_score      int not null default 100,
  is_published   boolean not null default true,
  created_at     timestamptz not null default now()
);
create index if not exists assignments_class_idx on assignments (class_id, due_at desc);

create table if not exists submissions (
  id            bigint generated always as identity primary key,
  assignment_id bigint not null references assignments(id) on delete cascade,
  student_id    bigint not null references students(id) on delete cascade,
  student_name  text,
  file_url      text,
  status        text not null default 'submitted',
  score         numeric,
  feedback      text,
  graded_by     text,
  graded_at     timestamptz,
  submitted_at  timestamptz not null default now(),
  created_at    timestamptz not null default now()
);
create index if not exists submissions_assignment_idx on submissions (assignment_id);
create index if not exists submissions_student_idx on submissions (student_id);

create table if not exists attendance (
  id         bigint generated always as identity primary key,
  student_id bigint not null references students(id) on delete cascade,
  class_id   bigint references classes(id) on delete set null,
  date       text not null,
  status     text not null default 'hadir',
  note       text,
  created_at timestamptz not null default now()
);
create index if not exists attendance_student_idx on attendance (student_id, date desc);

create table if not exists grades (
  id         bigint generated always as identity primary key,
  student_id bigint not null references students(id) on delete cascade,
  subject_id bigint not null references subjects(id) on delete cascade,
  component  text not null default 'Umum',
  semester   text,
  weight     numeric not null default 1,
  note       text,
  created_by text,
  created_at timestamptz not null default now()
);
create index if not exists grades_student_idx on grades (student_id, subject_id);

create table if not exists learning_materials (
  id           bigint generated always as identity primary key,
  class_id     bigint references classes(id) on delete cascade,
  subject_id   bigint references subjects(id) on delete cascade,
  teacher_id   uuid references profiles(id) on delete set null,
  teacher_name text,
  title        text not null default 'Materi',
  description  text,
  file_url     text,
  link_url     text,
  video_url    text,
  visibility   text not null default 'kelas',
  created_at   timestamptz not null default now()
);

create table if not exists teaching_journals (
  id             bigint generated always as identity primary key,
  class_id       bigint references classes(id) on delete set null,
  subject_id     bigint references subjects(id) on delete set null,
  teacher_id     uuid references profiles(id) on delete set null,
  teacher_name   text,
  date           text not null,
  activity       text not null,
  notes          text,
  attachment_url text,
  created_at     timestamptz not null default now()
);

create table if not exists portal_messages (
  id          bigint generated always as identity primary key,
  student_id  bigint references students(id) on delete cascade,
  sender_id   uuid references auth.users(id) on delete set null,
  sender_name text,
  sender_role text,
  message     text not null,
  is_read     boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- 10) OPERASIONAL
-- ============================================================

create table if not exists incoming_letters (
  id            bigint generated always as identity primary key,
  letter_no     text,
  received_date text,
  sender        text,
  subject       text not null,
  category      text,
  file_url      text,
  disposition   text,
  status        text,
  created_at    timestamptz not null default now()
);

create table if not exists outgoing_letters (
  id        bigint generated always as identity primary key,
  letter_no text,
  date      text,
  recipient text,
  subject   text not null,
  body      text,
  signer    text,
  status    text,
  file_url  text,
  created_at timestamptz not null default now()
);

create table if not exists meetings (
  id        bigint generated always as identity primary key,
  title     text not null,
  date      text,
  agenda    text,
  attendees text,
  minutes   text,
  decisions text,
  follow_up text,
  file_url  text,
  created_at timestamptz not null default now()
);

create table if not exists assets (
  id                bigint generated always as identity primary key,
  name              text not null,
  code              text,
  category          text,
  location          text,
  condition         text,
  acquired_date     text,
  responsible_person text,
  notes             text,
  created_at        timestamptz not null default now()
);

create table if not exists facility_bookings (
  id            bigint generated always as identity primary key,
  facility_name text not null,
  requester     text not null,
  purpose       text,
  start_at      timestamptz not null,
  end_at        timestamptz not null,
  status        text not null default 'pending',
  notes         text,
  created_at    timestamptz not null default now()
);

create table if not exists media_files (
  id          bigint generated always as identity primary key,
  file_name   text not null,
  url         text,
  path        text,
  mime_type   text,
  size_bytes  bigint,
  folder      text,
  alt_text    text,
  caption     text,
  category    text,
  uploaded_by text,
  created_at  timestamptz not null default now()
);
create index if not exists media_files_created_idx on media_files (created_at desc);

create table if not exists content_revisions (
  id          bigint generated always as identity primary key,
  resource    text not null,
  resource_id text,
  title       text,
  body        text,
  snapshot    jsonb,
  edited_by   text,
  created_at  timestamptz not null default now()
);

create table if not exists module_status (
  id         bigint generated always as identity primary key,
  module_key text,
  name       text not null,
  status     text not null default 'ok',
  notes      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- 11) KEAMANAN: RLS aktif + default-deny di SEMUA tabel
--     (akses data hanya via API server dengan service role;
--      klien anonim tidak bisa membaca/menulis apa pun)
-- ============================================================
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','user_roles','role_permissions','site_settings','audit_logs','notifications',
    'analytics_events','analytics_daily','content_revisions','media_files','module_status',
    'pages','news_categories','news','announcements','agendas','hero_slides','videos','posters',
    'galleries','gallery_items','documents','links','faqs','services','navigation_menus',
    'teachers','facilities','programs','achievements','partners',
    'osis_candidates','osis_officials','public_information','livestreams','work_categories',
    'student_works','moderation_logs','complaints','complaint_messages','guestbook_entries',
    'contact_messages','information_requests','letter_requests','satisfaction_surveys',
    'ppdb_registrations','ppdb_documents',
    'book_categories','books','book_digital','loans','reservations',
    'academic_years','classes','subjects','schedules','students','guardian_students',
    'student_points','permission_requests','assignments','submissions','attendance','grades',
    'learning_materials','teaching_journals','portal_messages',
    'incoming_letters','outgoing_letters','meetings','assets','facility_bookings'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists publik_baca on %I', t);
  end loop;
end $$;

-- ============================================================
-- 12) SEED: peran & izin bawaan (sumber kebenaran: permissions.js)
-- ============================================================
insert into role_permissions (role, permission) values
  ('super_admin', '*'),
  ('admin', 'dashboard.view'), ('admin', 'analytics.view'), ('admin', 'pages.manage'), ('admin', 'pages.publish'),
  ('admin', 'news.manage'), ('admin', 'news.publish'), ('admin', 'announcements.manage'), ('admin', 'agendas.manage'),
  ('admin', 'galleries.manage'), ('admin', 'documents.manage'), ('admin', 'links.manage'), ('admin', 'faqs.manage'),
  ('admin', 'services.manage'), ('admin', 'navigation.manage'), ('admin', 'profile.manage'), ('admin', 'media.manage'),
  ('admin', 'services_queue.manage'), ('admin', 'admissions.manage'), ('admin', 'settings.manage'),
  ('kepala_sekolah', 'dashboard.view'), ('kepala_sekolah', 'analytics.view'), ('kepala_sekolah', 'news.approve'),
  ('kepala_sekolah', 'pages.publish'), ('kepala_sekolah', 'audit.view'),
  ('wakasek', 'dashboard.view'), ('wakasek', 'analytics.view'), ('wakasek', 'academics.manage'), ('wakasek', 'news.manage'),
  ('wakasek', 'agendas.manage'), ('wakasek', 'profile.manage'),
  ('operator', 'dashboard.view'), ('operator', 'admissions.manage'), ('operator', 'services_queue.manage'),
  ('operator', 'library.manage'), ('operator', 'operations.manage'), ('operator', 'academics.manage'),
  ('operator', 'profile.manage'), ('operator', 'media.manage'), ('operator', 'documents.manage'),
  ('editor', 'dashboard.view'), ('editor', 'news.manage'), ('editor', 'pages.manage'), ('editor', 'galleries.manage'),
  ('editor', 'media.manage'), ('editor', 'documents.manage'), ('editor', 'links.manage'), ('editor', 'faqs.manage'),
  ('editor', 'services.manage'), ('editor', 'services_queue.manage'),
  ('guru', 'dashboard.view'), ('guru', 'portal.use'),
  ('tendik', 'dashboard.view'), ('tendik', 'portal.use'), ('tendik', 'operations.manage'),
  ('pustakawan', 'dashboard.view'), ('pustakawan', 'portal.use'), ('pustakawan', 'library.manage'),
  ('ppid', 'dashboard.view'), ('ppid', 'portal.use'), ('ppid', 'services_queue.manage'),
  ('siswa', 'portal.use'), ('orang_tua', 'portal.use')
on conflict (role, permission) do nothing;

-- ============================================================
-- 13) SEED: pengaturan situs (honest defaults — nilai resmi dari Dapodik)
-- ============================================================
insert into site_settings (key, value, label, description, group_name) values
  ('school_name', 'SMP NEGERI 1 AMLAPURA', 'Nama Resmi Sekolah', 'Dipakai di header, footer, login, admin.', 'identitas'),
  ('motto', '', 'Semboyan Sekolah', 'Tampil di header dan footer. Isi di Admin → Brand.', 'identitas'),
  ('footer_description', 'Platform digital resmi sekolah: informasi, layanan publik, dan portal warga sekolah.', 'Deskripsi Footer', 'Teks singkat di footer.', 'identitas'),
  ('npsn', '50102776', 'NPSN', 'Nomor Pokok Sekolah Nasional (Dapodik).', 'identitas'),
  ('accreditation', 'A', 'Akreditasi', 'Peringkat akreditasi (BAN-S/M).', 'identitas'),
  ('address', 'Jl. Ngurah Rai Amlapura, Susuan, Kec. Karangasem, Kab. Karangasem, Bali 80811', 'Alamat', 'Alamat resmi sekolah.', 'kontak'),
  ('phone', '(0363) 21288', 'Telepon', 'Telepon resmi sekolah.', 'kontak'),
  ('email', 'info@smpn1amlapura.sch.id', 'Email', 'Email resmi sekolah.', 'kontak'),
  ('office_hours', '', 'Jam Layanan', 'Jam layanan sekolah.', 'kontak'),
  ('whatsapp', '', 'WhatsApp', 'Nomor WA resmi (hanya angka).', 'kontak'),
  ('watermark', 'Situs resmi sekolah — seluruh hak cipta dilindungi.', 'Watermark Footer', 'Teks hak cipta di footer.', 'identitas'),
  ('protect_content', 'false', 'Proteksi Konten', 'true = anti-salin teks aktif.', 'privasi'),
  ('ppdb_open', 'false', 'SPMB Dibuka', 'true = pendaftaran SPMB/PPDB online diterima.', 'spmb'),
  ('home_sections', '', 'Susunan Beranda', 'JSON susunan section beranda (Admin → Beranda).', 'beranda'),
  ('school_stats_mode', 'auto', 'Sumber Statistik', 'auto = Dapodik, manual = kiriman petugas.', 'kontak'),
  ('instagram', '', 'Instagram', 'URL resmi Instagram (https).', 'sosial'),
  ('facebook', '', 'Facebook', 'URL resmi Facebook (https).', 'sosial'),
  ('youtube', '', 'YouTube', 'URL resmi YouTube (https).', 'sosial'),
  ('tiktok', '', 'TikTok', 'URL resmi TikTok (https).', 'sosial'),
  ('x_twitter', '', 'X (Twitter)', 'URL resmi X/Twitter (https).', 'sosial'),
  ('social_order', 'instagram,facebook,youtube,tiktok,x_twitter', 'Urutan Media Sosial', 'Urutan ikon, dipisah koma.', 'sosial'),
  ('social_hidden', '', 'Media Sosial Disembunyikan', 'Kunci yang disembunyikan, dipisah koma.', 'sosial'),
  ('brand_primary_color', '', 'Warna Utama Brand', 'Hex #RRGGBB; kosong = emas bawaan.', 'identitas'),
  ('brand_primary_color_enabled', 'true', 'Terapkan Warna Utama', 'true = warna dipakai di seluruh situs.', 'identitas'),
  ('map_lat', '-8.4336', 'Koordinat Latitude', 'Peta lokasi (Dapodik).', 'kontak'),
  ('map_lng', '115.6114', 'Koordinat Longitude', 'Peta lokasi (Dapodik).', 'kontak'),
  ('logo_url', '', 'Logo Sekolah', 'URL logo resmi; diunggah via Admin → Brand.', 'identitas')
on conflict (key) do nothing;

-- ============================================================
-- 14) SEED: menu navigasi awal (semua tautan halamannya ada)
-- ============================================================
insert into navigation_menus (label, url, icon, sort_order, is_visible, is_system) values
  ('Beranda', '/', 'home', 1, true, false),
  ('Profil', '/profil', 'school', 2, true, false),
  ('Akademik', '/akademik', 'book-open', 3, true, false),
  ('Warga Sekolah', '/warga-sekolah', 'users', 4, true, false),
  ('Berita', '/berita', 'newspaper', 5, true, false),
  ('Galeri', '/galeri', 'image', 6, true, false),
  ('Informasi', '/informasi', 'info', 7, true, false),
  ('SPMB', '/spmb', 'clipboard-list', 8, true, false),
  ('Perpustakaan', '/perpustakaan', 'library', 9, true, false),
  ('Mading Digital', '/mading', 'pen-tool', 10, true, false),
  ('Kontak', '/kontak', 'mail', 11, true, false)
on conflict do nothing;

-- ============================================================
-- 15) SEED: kategori bawaan
-- ============================================================
insert into news_categories (name, slug, color) values
  ('Berita Sekolah', 'berita-sekolah', '#1F6FB2'),
  ('Prestasi', 'prestasi', '#1E7B4D'),
  ('Pengumuman Resmi', 'pengumuman-resmi', '#B4690E')
on conflict (slug) do nothing;

insert into work_categories (name, slug) values
  ('Cerpen & Puisi', 'cerpen-puisi'),
  ('Mading Kelas', 'mading-kelas'),
  ('Karya Digital', 'karya-digital')
on conflict (slug) do nothing;

insert into book_categories (name, slug) values
  ('Buku Pelajaran', 'buku-pelajaran'),
  ('Buku Fiksi', 'buku-fiksi'),
  ('Buku Referensi', 'buku-referensi')
on conflict (slug) do nothing;

-- Selesai. Lanjutkan dengan 01_skema.sql → 02_data_dan_akses.sql → 03_fitur_brand_peta.sql
