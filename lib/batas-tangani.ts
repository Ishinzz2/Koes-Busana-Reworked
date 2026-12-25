// Batas waktu admin menangani pesanan baru. Modul murni: dipakai server, halaman, dan tes.

/** Admin diingatkan sekian jam sebelum tenggat. */
export const PENGINGAT_JAM = 12;

/** Batas bawaan. Admin bisa mengubahnya di pengaturan toko. */
export const BATAS_TANGANI_JAM = 48;

/**
 * Tenggat dihitung jam penuh sejak pesanan dibuat dan disimpan di pesanan sebagai
 * waktu UTC, jadi tidak bergantung pada zona waktu server dan tidak ikut berubah
 * saat pengaturan diubah. Tampilannya selalu WIB.
 */
export const batasTanganiDari = (dibuat: string, jam = BATAS_TANGANI_JAM) =>
  new Date(new Date(dibuat).getTime() + jam * 3_600_000).toISOString();

/** 48 menjadi "2 hari (48 jam)", 36 menjadi "36 jam". */
export const teksJam = (jam: number) => (jam % 24 === 0 ? `${jam / 24} hari (${jam} jam)` : `${jam} jam`);

/** Lama batas sebuah pesanan, dihitung dari tenggat yang tersimpan. */
export const jamBatas = (p: { tanggalPesan: string; batasTanganiAt: string }) =>
  Math.round((new Date(p.batasTanganiAt).getTime() - new Date(p.tanggalPesan).getTime()) / 3_600_000);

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
export const alasanBatalOtomatis = (jam: number, adaUang: boolean) =>
  `Dibatalkan otomatis karena belum ditangani toko dalam ${teksJam(jam)} sejak pesanan dibuat.` +
  (adaUang ? " Pembayaran yang sudah diterima akan dikembalikan." : "");
