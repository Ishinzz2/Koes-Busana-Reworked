/**
 * Batas waktu bawaan untuk pembayaran online (QRIS dan GoPay). Admin bisa
 * mengubahnya di pengaturan toko, jadi setiap pembayaran menyimpan batasnya
 * sendiri (`batasMenit`). Server dan hitung mundur di browser memakai nilai itu.
 */
export const BATAS_BAYAR_MENIT = 45;

/** Batas satu pembayaran. `batasMenit` kosong pada pembayaran sebelum aturan ini ada. */
export type MulaiBayar = { dibayarAt: string; batasMenit?: number | null };

export const batasMenitDari = (b: Pick<MulaiBayar, "batasMenit">) => b.batasMenit ?? BATAS_BAYAR_MENIT;

/** Waktu habisnya sebuah pembayaran. */
export const tenggatBayar = (b: MulaiBayar) =>
  new Date(new Date(b.dibayarAt).getTime() + batasMenitDari(b) * 60_000);

/**
 * Sudah lewat tenggat. Server memberi kelonggaran satu menit agar pembayaran
 * yang selesai tepat di detik terakhir tidak ikut dibatalkan karena jam berbeda.
 */
export const lewatTenggat = (b: MulaiBayar, sekarang = Date.now(), kelonggaranMs = 60_000) =>
  sekarang > tenggatBayar(b).getTime() + kelonggaranMs;
