/**
 * Batas waktu menyelesaikan pembayaran online (QRIS dan GoPay). Dipakai server
 * untuk menandai kedaluwarsa dan browser untuk hitung mundur, jadi keduanya
 * selalu sama.
 */
export const BATAS_BAYAR_MENIT = 45;

const BATAS_MS = BATAS_BAYAR_MENIT * 60_000;

/** Waktu habisnya pembayaran yang dimulai pada `mulai` (ISO). */
export const tenggatBayar = (mulai: string) => new Date(new Date(mulai).getTime() + BATAS_MS);

/**
 * Sudah lewat tenggat. Server memberi kelonggaran satu menit agar pembayaran
 * yang selesai tepat di detik terakhir tidak ikut dibatalkan karena jam berbeda.
 */
export const lewatTenggat = (mulai: string, sekarang = Date.now(), kelonggaranMs = 60_000) =>
  sekarang > tenggatBayar(mulai).getTime() + kelonggaranMs;

/** Sisa waktu dalam detik, tidak pernah negatif. */
export const sisaDetikBayar = (mulai: string, sekarang = Date.now()) =>
  Math.max(0, Math.floor((tenggatBayar(mulai).getTime() - sekarang) / 1000));
