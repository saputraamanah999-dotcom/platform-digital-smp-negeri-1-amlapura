// Whitelisted resources for the generic admin CRUD API.
// Every column that may be written is declared here with its type; anything
// not listed is ignored on write and cannot be used for sorting.
const T = { text: 'text', html: 'html', int: 'int', num: 'num', bool: 'bool', date: 'date' };

export const RESOURCES = {
  pages: {
    table: 'pages', perm: 'pages.manage', publishPerm: 'pages.publish',
    cols: { slug: T.text, title: T.text, subtitle: T.text, body: T.html, cover_url: T.text, meta_title: T.text, meta_description: T.text, is_published: T.bool, show_in_menu: T.bool, is_placeholder: T.bool, sort_order: T.int },
    req: ['title'], search: ['title', 'slug'], order: 'sort_order', asc: true, slugFrom: 'title', versioned: true, publishCol: 'is_published',
    publicUrl: (r) => `/halaman/${r.slug}`,
  },
  news: {
    table: 'news', perm: 'news.manage', publishPerm: 'news.publish', approvePerm: 'news.approve',
    cols: { title: T.text, slug: T.text, excerpt: T.text, body: T.html, cover_url: T.text, category_id: T.int, tags: T.text, author_name: T.text, editor_name: T.text, source: T.text, status: T.text, published_at: T.date, scheduled_at: T.date, is_featured: T.bool, is_placeholder: T.bool, meta_title: T.text, meta_description: T.text },
    req: ['title'], search: ['title', 'excerpt', 'tags'], order: 'created_at', slugFrom: 'title', versioned: true,
    statusCol: 'status', statuses: ['draft', 'review', 'approved', 'scheduled', 'published', 'archived'],
    publicUrl: (r) => `/berita/${r.slug}`,
  },
  news_categories: { importable: true, table: 'news_categories', perm: 'news.manage', cols: { name: T.text, slug: T.text, color: T.text }, req: ['name'], search: ['name'], order: 'name', asc: true, slugFrom: 'name' },
  osis_candidates: {
    table: 'osis_candidates', perm: 'profile.manage',
    cols: { name: T.text, class_name: T.text, serial_no: T.int, photo_url: T.text, vision: T.text, mission: T.text, sort_order: T.int, is_active: T.bool, is_published: T.bool },
    req: ['name'], search: ['name', 'class_name'], order: 'serial_no', asc: true, publishCol: 'is_published',
  },
  osis_officials: {
    table: 'osis_officials', perm: 'profile.manage',
    cols: { position: T.text, name: T.text, class_name: T.text, photo_url: T.text, period: T.text, sort_order: T.int, is_published: T.bool },
    req: ['name'], search: ['name', 'position'], order: 'sort_order', asc: true, publishCol: 'is_published',
  },
  book_digital: {
    table: 'book_digital', perm: 'library.manage',
    cols: { book_id: T.int, label: T.text, file_url: T.text, is_public: T.bool },
    req: ['book_id', 'file_url'], search: ['label'], order: 'created_at',
  },
  hero_slides: {
    table: 'hero_slides', perm: 'pages.manage', publishPerm: 'pages.publish',
    cols: { title: T.text, subtitle: T.text, image_url: T.text, alt_text: T.text, cta_label: T.text, cta_url: T.text, sort_order: T.int, is_published: T.bool },
    req: ['title'], search: ['title', 'subtitle'], order: 'sort_order', asc: true, publishCol: 'is_published',
  },
  videos: {
    table: 'videos', perm: 'galleries.manage',
    cols: { title: T.text, description: T.text, url: T.text, platform: T.text, thumbnail_url: T.text, category: T.text, duration: T.text, sort_order: T.int, is_published: T.bool },
    req: ['title', 'url'], search: ['title', 'category'], order: 'sort_order', asc: true, publishCol: 'is_published',
  },
  posters: {
    table: 'posters', perm: 'galleries.manage',
    cols: { title: T.text, category: T.text, description: T.text, image_url: T.text, sort_order: T.int, is_published: T.bool },
    req: ['title'], search: ['title', 'category'], order: 'sort_order', asc: true, publishCol: 'is_published',
  },
  banners: {
    table: 'banners', perm: 'announcements.manage',
    cols: { title: T.text, body: T.html, display_type: T.text, category: T.text, priority: T.text, image_url: T.text, alt_text: T.text, cta_label: T.text, cta_url: T.text, color: T.text, device_target: T.text, page_target: T.text, frequency: T.text, target_audience: T.text, start_date: T.date, end_date: T.date, status: T.text, is_active: T.bool },
    req: ['title'], search: ['title', 'body', 'category'], order: 'created_at', statusCol: 'status', statuses: ['draft', 'published', 'archived'],
  },
  announcements: {
    table: 'announcements', perm: 'announcements.manage',
    cols: { title: T.text, body: T.html, category: T.text, priority: T.text, cta_label: T.text, cta_url: T.text, target_audience: T.text, start_date: T.date, end_date: T.date, status: T.text, is_banner: T.bool },
    req: ['title'], search: ['title', 'body'], order: 'created_at', statusCol: 'status', statuses: ['draft', 'published', 'archived'],
  },
  agendas: {
    table: 'agendas', perm: 'agendas.manage',
    cols: { title: T.text, slug: T.text, description: T.html, category: T.text, start_at: T.date, end_at: T.date, location: T.text, organizer: T.text, audience: T.text, poster_url: T.text, status: T.text, is_published: T.bool },
    req: ['title', 'start_at'], search: ['title', 'location'], order: 'start_at', slugFrom: 'title', publishCol: 'is_published',
  },
  faqs: { table: 'faqs', perm: 'faqs.manage', cols: { question: T.text, answer: T.html, category: T.text, sort_order: T.int, is_published: T.bool }, req: ['question', 'answer'], search: ['question', 'answer'], order: 'sort_order', asc: true, publishCol: 'is_published' },
  services: { table: 'services', perm: 'services.manage', cols: { name: T.text, slug: T.text, description: T.html, requirements: T.text, flow: T.text, duration: T.text, cost: T.text, contact: T.text, icon: T.text, is_published: T.bool, sort_order: T.int }, req: ['name'], search: ['name', 'description'], order: 'sort_order', asc: true, slugFrom: 'name', publishCol: 'is_published' },
  navigation_menus: { table: 'navigation_menus', perm: 'navigation.manage', cols: { label: T.text, url: T.text, parent_id: T.int, icon: T.text, sort_order: T.int, target: T.text, is_visible: T.bool, is_system: T.bool }, req: ['label', 'url'], search: ['label', 'url'], order: 'sort_order', asc: true },
  teachers: { importable: true, table: 'teachers', perm: 'profile.manage', cols: { full_name: T.text, nip: T.text, position: T.text, subject: T.text, category: T.text, bio: T.html, education: T.text, email: T.text, photo_url: T.text, is_published: T.bool, sort_order: T.int, profile_id: T.text }, req: ['full_name'], search: ['full_name', 'position', 'subject'], order: 'sort_order', asc: true, publishCol: 'is_published' },
  facilities: { table: 'facilities', perm: 'profile.manage', cols: { name: T.text, description: T.html, category: T.text, image_url: T.text, capacity: T.text, condition: T.text, sort_order: T.int, is_published: T.bool }, req: ['name'], search: ['name', 'category'], order: 'sort_order', asc: true, publishCol: 'is_published' },
  programs: { table: 'programs', perm: 'profile.manage', cols: { title: T.text, slug: T.text, category: T.text, description: T.html, coach: T.text, schedule: T.text, location: T.text, image_url: T.text, is_published: T.bool, sort_order: T.int }, req: ['title'], search: ['title', 'category'], order: 'sort_order', asc: true, slugFrom: 'title', publishCol: 'is_published' },
  achievements: { table: 'achievements', perm: 'profile.manage', cols: { title: T.text, level: T.text, category: T.text, date: T.text, result: T.text, participants: T.text, description: T.html, image_url: T.text, is_published: T.bool }, req: ['title'], search: ['title', 'participants'], order: 'date', publishCol: 'is_published' },
  partners: { table: 'partners', perm: 'profile.manage', cols: { name: T.text, type: T.text, description: T.text, logo_url: T.text, website_url: T.text, is_published: T.bool, sort_order: T.int }, req: ['name'], search: ['name'], order: 'sort_order', asc: true, publishCol: 'is_published' },
  galleries: { table: 'galleries', perm: 'galleries.manage', cols: { title: T.text, slug: T.text, description: T.html, category: T.text, cover_url: T.text, event_date: T.text, location: T.text, photographer: T.text, is_published: T.bool, sort_order: T.int }, req: ['title'], search: ['title', 'category'], order: 'created_at', slugFrom: 'title', publishCol: 'is_published' },
  gallery_items: { table: 'gallery_items', perm: 'galleries.manage', cols: { gallery_id: T.int, media_url: T.text, caption: T.text, alt_text: T.text, sort_order: T.int }, req: ['gallery_id', 'media_url'], search: ['caption'], order: 'sort_order', asc: true },
  documents: { table: 'documents', perm: 'documents.manage', cols: { title: T.text, description: T.text, category: T.text, file_url: T.text, file_size: T.text, file_type: T.text, version: T.text, is_published: T.bool }, req: ['title', 'file_url'], search: ['title', 'category'], order: 'created_at', publishCol: 'is_published' },
  // ===== Data Sekolah (Dapodik) — v4 =====
  school_stats: {
    table: 'school_stats', perm: 'profile.manage',
    cols: { semester: T.text, siswa_l: T.int, siswa_p: T.int, rombel: T.int, guru: T.int, tendik: T.int, sumber: T.text },
    req: ['semester'], search: ['semester'], order: 'dibuat_pada', readonlyCols: ['sumber'],
  },
  school_facilities: {
    importable: true, table: 'school_facilities', perm: 'profile.manage',
    cols: { nama: T.text, jumlah: T.int, baik: T.int, ringan: T.int, sedang: T.int, berat: T.int, deskripsi: T.text, foto_urls: T.text, urutan: T.int, tampil: T.bool },
    req: ['nama'], search: ['nama', 'deskripsi'], order: 'urutan', asc: true, publishCol: 'tampil',
  },
  school_indicators: {
    importable: true, table: 'school_indicators', perm: 'profile.manage',
    cols: { nama: T.text, kelengkapan: T.num, validitas: T.num, mutakhir: T.num, urutan: T.int },
    req: ['nama'], search: ['nama'], order: 'urutan', asc: true,
  },
  links: { importable: true, table: 'links', perm: 'links.manage', cols: { label: T.text, url: T.text, category: T.text, icon: T.text, sort_order: T.int, is_published: T.bool, checked_at: T.date }, req: ['label', 'url'], search: ['label', 'category'], order: 'sort_order', asc: true, publishCol: 'is_published' },
  livestreams: { table: 'livestreams', perm: 'services_queue.manage', cols: { title: T.text, description: T.html, platform: T.text, embed_url: T.text, poster_url: T.text, scheduled_at: T.date, status: T.text, is_published: T.bool }, req: ['title'], search: ['title'], order: 'scheduled_at', publishCol: 'is_published' },
  public_information: { table: 'public_information', perm: 'services_queue.manage', cols: { title: T.text, category: T.text, description: T.text, file_url: T.text, year: T.text, is_published: T.bool }, req: ['title'], search: ['title', 'category'], order: 'created_at', publishCol: 'is_published' },
  books: { importable: true, table: 'books', perm: 'library.manage', cols: { title: T.text, author: T.text, publisher: T.text, year: T.text, isbn: T.text, category_id: T.int, cover_url: T.text, language: T.text, summary: T.text, shelf: T.text, inventory_code: T.text, total_copies: T.int, available_copies: T.int, is_published: T.bool }, req: ['title'], search: ['title', 'author', 'isbn', 'inventory_code'], order: 'created_at', publishCol: 'is_published' },
  book_categories: { importable: true, table: 'book_categories', perm: 'library.manage', cols: { name: T.text, slug: T.text }, req: ['name'], search: ['name'], order: 'name', asc: true, slugFrom: 'name' },
  work_categories: { importable: true, table: 'work_categories', perm: 'services_queue.manage', cols: { name: T.text, slug: T.text }, req: ['name'], search: ['name'], order: 'name', asc: true, slugFrom: 'name' },
  student_works: { table: 'student_works', perm: 'services_queue.manage', cols: { title: T.text, slug: T.text, category_id: T.int, description: T.text, content: T.html, author_name: T.text, author_class: T.text, status: T.text, moderator_notes: T.text, is_featured: T.bool }, req: ['title'], search: ['title', 'author_name'], order: 'created_at', statusCol: 'status', statuses: ['pending', 'approved', 'revision', 'rejected', 'published', 'archived'] },
  complaints: { table: 'complaints', perm: 'services_queue.manage', cols: { status: T.text, assigned_to: T.text, internal_notes: T.text, category: T.text }, req: [], search: ['ticket_code', 'title', 'category'], order: 'created_at', statusCol: 'status', statuses: ['received', 'in_progress', 'waiting_info', 'resolved', 'closed'] },
  guestbook_entries: { table: 'guestbook_entries', perm: 'services_queue.manage', cols: { status: T.text }, req: [], search: ['name', 'message'], order: 'created_at', statusCol: 'status', statuses: ['pending', 'approved', 'rejected'] },
  information_requests: { table: 'information_requests', perm: 'services_queue.manage', cols: { status: T.text, response: T.text }, req: [], search: ['request_code', 'applicant_name'], order: 'created_at', statusCol: 'status', statuses: ['received', 'in_progress', 'waiting_info', 'resolved', 'rejected'] },
  contact_messages: { table: 'contact_messages', perm: 'services_queue.manage', cols: { status: T.text }, req: [], search: ['name', 'subject', 'email'], order: 'created_at', statusCol: 'status', statuses: ['new', 'read', 'replied', 'archived'] },
  ppdb_registrations: { table: 'ppdb_registrations', perm: 'admissions.manage', cols: { status: T.text, notes: T.text, pathway: T.text }, req: [], search: ['registration_no', 'full_name', 'nisn', 'school_origin'], order: 'created_at', statusCol: 'status', statuses: ['draft', 'submitted', 'review', 'needs_correction', 'accepted', 'rejected', 'waitlisted'] },
  academic_years: { table: 'academic_years', perm: 'academics.manage', cols: { name: T.text, start_date: T.text, end_date: T.text, is_active: T.bool }, req: ['name'], search: ['name'], order: 'name' },
  classes: { table: 'classes', perm: 'academics.manage', cols: { name: T.text, grade: T.text, academic_year_id: T.int, homeroom_teacher_id: T.text, homeroom_teacher_name: T.text, capacity: T.int }, req: ['name'], search: ['name'], order: 'name', asc: true },
  subjects: { table: 'subjects', perm: 'academics.manage', cols: { name: T.text, code: T.text, category: T.text }, req: ['name'], search: ['name', 'code'], order: 'name', asc: true },
  schedules: { table: 'schedules', perm: 'academics.manage', cols: { class_id: T.int, subject_id: T.int, teacher_id: T.text, teacher_name: T.text, day: T.text, start_time: T.text, end_time: T.text, room: T.text }, req: ['class_id', 'subject_id', 'day', 'start_time', 'end_time'], search: ['day', 'room', 'teacher_name'], order: 'day' },
  students: { importable: true, table: 'students', perm: 'academics.manage', cols: { user_id: T.text, nis: T.text, nisn: T.text, full_name: T.text, gender: T.text, class_id: T.int, guardian_name: T.text, guardian_phone: T.text, status: T.text }, req: ['full_name'], search: ['full_name', 'nis', 'nisn'], order: 'full_name', asc: true },
  guardian_students: { table: 'guardian_students', perm: 'academics.manage', cols: { guardian_user_id: T.text, student_id: T.int, relation: T.text, is_verified: T.bool }, req: ['guardian_user_id', 'student_id'], search: [], order: 'created_at' },
  loans: { table: 'loans', perm: 'library.manage', cols: { notes: T.text, due_at: T.date, status: T.text }, req: [], search: ['borrower_name'], order: 'created_at', statusCol: 'status', statuses: ['borrowed', 'returned', 'overdue'] },
  reservations: { table: 'reservations', perm: 'library.manage', cols: { status: T.text, notes: T.text }, req: [], search: ['borrower_name'], order: 'created_at', statusCol: 'status', statuses: ['pending', 'ready', 'fulfilled', 'cancelled'] },
  incoming_letters: { table: 'incoming_letters', perm: 'operations.manage', cols: { letter_no: T.text, received_date: T.text, sender: T.text, subject: T.text, category: T.text, file_url: T.text, disposition: T.text, status: T.text }, req: ['subject'], search: ['letter_no', 'sender', 'subject'], order: 'received_date' },
  outgoing_letters: { table: 'outgoing_letters', perm: 'operations.manage', cols: { letter_no: T.text, date: T.text, recipient: T.text, subject: T.text, body: T.html, signer: T.text, status: T.text, file_url: T.text }, req: ['subject'], search: ['letter_no', 'recipient', 'subject'], order: 'date' },
  meetings: { table: 'meetings', perm: 'operations.manage', cols: { title: T.text, date: T.text, agenda: T.text, attendees: T.text, minutes: T.text, decisions: T.text, follow_up: T.text, file_url: T.text }, req: ['title'], search: ['title', 'agenda'], order: 'date' },
  assets: { importable: true, table: 'assets', perm: 'operations.manage', cols: { name: T.text, code: T.text, category: T.text, location: T.text, condition: T.text, acquired_date: T.text, responsible_person: T.text, notes: T.text }, req: ['name'], search: ['name', 'code', 'location'], order: 'name', asc: true },
  facility_bookings: { table: 'facility_bookings', perm: 'operations.manage', cols: { facility_name: T.text, requester: T.text, purpose: T.text, start_at: T.date, end_at: T.date, status: T.text, notes: T.text }, req: ['facility_name', 'requester', 'start_at', 'end_at'], search: ['facility_name', 'requester', 'purpose'], order: 'start_at', statusCol: 'status', statuses: ['pending', 'approved', 'rejected', 'cancelled'] },
  module_status: { table: 'module_status', perm: ['settings.manage', 'dashboard.view'], writePerm: 'settings.manage', cols: { module_key: T.text, name: T.text, status: T.text, notes: T.text }, req: ['name'], search: ['name', 'module_key'], order: 'id', asc: true },
  student_points: { table: 'student_points', perm: 'academics.manage', cols: { student_id: T.int, type: T.text, title: T.text, points: T.int, date: T.text, note: T.text }, req: ['student_id', 'title'], search: ['title', 'note'], order: 'date' },
  permission_requests: { table: 'permission_requests', perm: 'academics.manage', statusCol: 'status', statuses: ['pending', 'approved', 'rejected'], cols: { status: T.text, review_note: T.text }, req: [], search: ['reason', 'type'], order: 'created_at' },
  letter_requests: { table: 'letter_requests', perm: 'services_queue.manage', statusCol: 'status', statuses: ['submitted', 'processing', 'ready', 'rejected'], cols: { status: T.text, notes: T.text, result_url: T.text }, req: [], search: ['request_code', 'applicant_name', 'letter_type'], order: 'created_at' },
  site_settings: { table: 'site_settings', perm: 'settings.manage', cols: { key: T.text, value: T.text, label: T.text, description: T.text, group_name: T.text }, req: ['key'], search: ['key', 'label', 'value'], order: 'id', asc: true },
  media_files: { table: 'media_files', perm: 'media.manage', cols: { alt_text: T.text, caption: T.text, category: T.text, folder: T.text }, req: [], search: ['file_name', 'alt_text', 'folder'], order: 'created_at' },

  // ===== Rilis 5.0 — fitur baru (Prompt Induk §7) =====
  site_reviews: { table: 'site_reviews', perm: 'services_queue.manage', cols: { name: T.text, role_label: T.text, rating: T.int, comment: T.text, status: T.text }, req: [], search: ['name', 'comment'], order: 'created_at', statusCol: 'status', statuses: ['pending', 'published', 'rejected'], publicUrl: () => '/ulasan' },
  polls: {
    table: 'polls', perm: 'services_queue.manage',
    cols: { question: T.text, description: T.text, status: T.text, start_date: T.date, end_date: T.date, target: T.text, is_published: T.bool },
    req: ['question'], search: ['question'], order: 'created_at', statusCol: 'status', statuses: ['draft', 'open', 'closed'], publicUrl: () => '/#jajak-pendapat',
  },
  poll_options: { table: 'poll_options', perm: 'services_queue.manage', cols: { poll_id: T.int, label: T.text, sort_order: T.int }, req: ['poll_id', 'label'], search: ['label'], order: 'sort_order', asc: true },
  comments: { table: 'comments', perm: 'services_queue.manage', cols: { status: T.text }, req: [], search: ['author_name', 'body'], order: 'created_at', statusCol: 'status', statuses: ['pending', 'published', 'rejected', 'flagged'] },
  lost_items: {
    table: 'lost_items', perm: 'services_queue.manage',
    cols: { title: T.text, description: T.text, photo_url: T.text, location: T.text, status: T.text, item_date: T.date, reporter_name: T.text, reporter_contact: T.text, claimed_by: T.text, is_published: T.bool },
    req: ['title'], search: ['title', 'location', 'reporter_name'], order: 'created_at', statusCol: 'status', statuses: ['lost', 'found', 'returned', 'closed'], publicUrl: () => '/barang-hilang',
  },
  alumni: {
    table: 'alumni', perm: 'services_queue.manage',
    cols: { full_name: T.text, graduation_year: T.text, class_name: T.text, education: T.text, occupation: T.text, email: T.text, phone: T.text, photo_url: T.text, story: T.text, status: T.text, consent: T.bool, is_public: T.bool },
    req: ['full_name'], search: ['full_name', 'graduation_year', 'occupation'], order: 'created_at', statusCol: 'status', statuses: ['pending', 'verified', 'rejected'], publicUrl: () => '/alumni',
  },
  extracurricular_members: {
    table: 'extracurricular_members', perm: 'academics.manage',
    cols: { program_id: T.int, student_name: T.text, class_name: T.text, status: T.text, notes: T.text },
    req: ['program_id', 'student_name'], search: ['student_name', 'class_name'], order: 'created_at', statusCol: 'status', statuses: ['pending', 'active', 'left'],
  },
  activity_logs: {
    table: 'activity_logs', perm: 'academics.manage',
    cols: { program_id: T.int, member_id: T.int, date: T.date, activity: T.text, attendees: T.int, coach_name: T.text, note: T.text },
    req: ['program_id', 'date', 'activity'], search: ['activity', 'coach_name'], order: 'date',
  },
  counseling_slots: {
    table: 'counseling_slots', perm: 'services_queue.manage',
    cols: { date: T.date, start_time: T.text, end_time: T.text, counselor_name: T.text, location: T.text, is_open: T.bool, notes: T.text },
    req: ['date', 'start_time'], search: ['counselor_name', 'location'], order: 'date',
  },
  counseling_bookings: {
    table: 'counseling_bookings', perm: 'services_queue.manage',
    cols: { status: T.text, notes: T.text }, req: [], search: ['requester_name', 'topic'], order: 'created_at', statusCol: 'status', statuses: ['pending', 'confirmed', 'done', 'cancelled'],
  },
};

export const READONLY = {
  audit_logs: { table: 'audit_logs', perm: 'audit.view', search: ['action', 'resource', 'user_email'], order: 'created_at' },
  content_revisions: { table: 'content_revisions', perm: ['news.manage', 'pages.manage'], search: ['title'], order: 'created_at' },
  profiles: { table: 'profiles', perm: 'users.manage', search: ['email', 'full_name'], order: 'created_at' },
  analytics_events: { table: 'analytics_events', perm: 'analytics.view', search: ['path'], order: 'created_at' },
  complaint_messages: { table: 'complaint_messages', perm: 'services_queue.manage', search: ['message'], order: 'created_at', asc: true },
  satisfaction_surveys: { table: 'satisfaction_surveys', perm: 'services_queue.manage', search: ['service_type', 'comment'], order: 'created_at' },
  ppdb_documents: { table: 'ppdb_documents', perm: 'admissions.manage', search: ['doc_type', 'file_name'], order: 'created_at', asc: true },
  push_subscriptions: { table: 'push_subscriptions', perm: 'settings.manage', search: ['user_agent'], order: 'created_at' },
  poll_votes: { table: 'poll_votes', perm: 'services_queue.manage', search: ['device_hash'], order: 'created_at' },
  reactions: { table: 'reactions', perm: 'services_queue.manage', search: ['kind'], order: 'created_at' },
};

export const UPDATED_AT_TABLES = new Set(['pages', 'news', 'complaints', 'ppdb_registrations', 'information_requests', 'site_settings', 'banners', 'permission_requests', 'letter_requests', 'site_reviews', 'polls', 'lost_items', 'alumni', 'extracurricular_members', 'activity_logs', 'counseling_slots', 'counseling_bookings']);
