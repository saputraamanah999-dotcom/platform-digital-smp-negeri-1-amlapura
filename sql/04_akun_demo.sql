-- ============================================================================
-- 04_akun_demo.sql — Sambungkan akun demo (sudah dibuat di Supabase Auth)
-- ke tabel profiles + user_roles.
-- SMP Negeri 1 Amlapura · 2026-12-23
--
-- Jalankan SETELAH 00_skema_inti.sql (butuh tabel profiles & user_roles).
-- Aman dijalankan ulang. Kata sandi akun demo ada di README —
-- WAJIB dihapus/dinonaktifkan sebelum produksi.
-- Kalau akun belum dibuat, blok ini otomatis melewati (tidak ada baris).
-- ============================================================================

do $$
declare u record;
begin
  for u in
    select id, email, coalesce(raw_user_meta_data->>'full_name', split_part(email,'@',1)) as nama
    from auth.users
    where email in (
      'superadmin@demo.amlapura.sch.id','editor@demo.amlapura.sch.id','guru@demo.amlapura.sch.id',
      'siswa@demo.amlapura.sch.id','wali@demo.amlapura.sch.id'
    )
  loop
    insert into profiles (id, email, full_name, role, is_active)
    values (u.id, u.email, u.nama,
      case u.email
        when 'superadmin@demo.amlapura.sch.id' then 'super_admin'
        when 'editor@demo.amlapura.sch.id' then 'editor'
        when 'guru@demo.amlapura.sch.id' then 'guru'
        when 'siswa@demo.amlapura.sch.id' then 'siswa'
        else 'orang_tua'
      end, true)
    on conflict (id) do nothing;

    insert into user_roles (user_id, role)
    values (u.id,
      case u.email
        when 'superadmin@demo.amlapura.sch.id' then 'super_admin'
        when 'editor@demo.amlapura.sch.id' then 'editor'
        when 'guru@demo.amlapura.sch.id' then 'guru'
        when 'siswa@demo.amlapura.sch.id' then 'siswa'
        else 'orang_tua'
      end)
    on conflict (user_id, role) do nothing;
  end loop;
end $$;
