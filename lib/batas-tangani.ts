// Batas waktu admin menangani pesanan baru. Modul murni: dipakai server, halaman, dan tes.

export const BATAS_TANGANI_JAM = 48;

/**
 * Tenggat dihitung 48 jam penuh sejak pesanan dibuat dan disimpan sebagai waktu
 * UTC, jadi tidak bergantung pada zona waktu server. Tampilannya selalu WIB.
 */
export const batasTanganiDari = (dibuat: string) =>
  new Date(new Date(dibuat).getTime() + BATAS_TANGANI_JAM * 3_600_000).toISOString();

type PesananTangani = {
  status: string;
  /** Kosong pada pesanan yang dibuat sebelum aturan ini ada, dan pesanan buatan admin. */
  batasTanganiAt?: string | null;
  ditanganiAt?: string | null;
};

/** Pesanan masih menunggu tindakan pertama dari admin. */
export const menungguDitangani = (p: PesananTangani) =>
  p.status === "baru" && Boolean(p.batasTanganiAt) && !p.ditanganiAt;

export const lewatBatasTangani = (p: PesananTangani, sekarang = Date.now()) =>
  menungguDitangani(p) && new Date(p.batasTanganiAt!).getTime() <= sekarang;

/** Satu kalimat yang sama untuk riwayat status, halaman pesanan, dan email. */
export const alasanBatalOtomatis = (adaUang: boolean) =>
  `Dibatalkan otomatis karena belum ditangani toko dalam ${BATAS_TANGANI_JAM / 24} hari (${BATAS_TANGANI_JAM} jam) sejak pesanan dibuat.` +
  (adaUang ? " Pembayaran yang sudah diterima akan dikembalikan." : "");
