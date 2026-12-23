import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Kunci publik (publishable/anon) aman dipakai di browser — kunci rahasia
// (sb_secret_…) TIDAK PERNAH berada di sini, hanya di Environment Variables
// Vercel untuk fungsi serverless (api/db-client.js).
//
// Nilai bawaan di bawah adalah URL + kunci PUBLISHABLE proyek ini. Kunci
// publishable memang dirancang untuk terekspos di browser (keamanan data
// dijaga Row Level Security), sehingga aman sebagai fallback agar situs yang
// di-deploy tetap terhubung meskipun env Vercel belum diisi.
const FALLBACK_URL = 'https://aagpwtkisifntknoukxd.supabase.co';
const FALLBACK_PUBLISHABLE_KEY = 'sb_publishable_-91b1dNxUAs3Vq7JkqyUiQ_Q_02bi9t';

const url =
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
  import.meta.env.SUPABASE_URL ||
  FALLBACK_URL;
const anon =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.SUPABASE_PUBLISHABLE_KEY ||
  FALLBACK_PUBLISHABLE_KEY;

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
