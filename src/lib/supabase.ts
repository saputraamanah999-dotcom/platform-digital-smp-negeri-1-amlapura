import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Kunci publik (publishable/anon) aman dipakai di browser. Kunci rahasia
// TIDAK PERNAH berada di sini — hanya di Environment Variables Vercel.
const url =
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
  import.meta.env.SUPABASE_URL;
const anon =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.SUPABASE_PUBLISHABLE_KEY;

let supabase: SupabaseClient;

if (url && anon) {
  supabase = createClient(url, anon, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
} else {
  // Klien cadangan agar aplikasi tetap jalan (mode tanpa backend): data publik
  // dan login akan gagal dengan pesan yang jelas, bukan crash saat inisialisasi.
  console.error('Supabase belum terhubung: set NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY di Vercel.');
  supabase = createClient('https://supabase.invalid', 'public-anon-key-placeholder', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export default supabase;
