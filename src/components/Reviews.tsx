import { ReviewsTeaser } from './InteractiveWidgets';

/**
 * Reviews — seksi ulasan & bintang di beranda (inventaris Prompt Induk §4).
 * Menampilkan ulasan nyata yang sudah dimoderasi (satu ulasan per perangkat,
 * batas per IP) beserta rata-rata bintang, plus tombol menuju /ulasan.
 * Data dimuat dari /api/reviews dengan polling 20 detik sebagai cadangan.
 */
export const Reviews = ReviewsTeaser;
export default ReviewsTeaser;
