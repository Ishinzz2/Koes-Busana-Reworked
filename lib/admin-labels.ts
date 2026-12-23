// Label tampilan untuk nilai enum backend. Aman dipakai klien dan server.

export const labelStatus: Record<string, string> = {
  baru: "Baru masuk",
  dipotong: "Dipotong",
  dijahit: "Dijahit",
  finishing: "Finishing",
  siap: "Siap diambil",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
};

export const labelStatusBayar: Record<string, string> = {
  menunggu_harga: "Menunggu harga",
  belum_bayar: "Belum bayar",
  kurang_dp: "DP kurang",
  dp_terbayar: "DP, belum lunas",
  lunas: "Lunas",
  lebih: "Lebih bayar",
};

export const labelJenisBayar: Record<string, string> = {
  dp: "DP 50%",
  pelunasan: "Pelunasan",
  penuh: "Bayar penuh",
};

export const labelMetode: Record<string, string> = {
  transfer: "Transfer bank",
  qris: "QRIS",
  gopay: "GoPay",
  tunai: "Tunai di toko",
};

export const labelVerifikasi: Record<string, string> = {
  pending: "Menunggu",
  valid: "Diterima",
  ditolak: "Ditolak",
  kedaluwarsa: "Tidak selesai",
};

export const labelMutasi: Record<string, string> = {
  masuk: "Stok masuk",
  pemakaian: "Pemakaian",
  koreksi: "Koreksi",
};

export const labelHubungan: Record<string, string> = {
  sendiri: "Sendiri",
  anak: "Anak",
  pasangan: "Pasangan",
  keluarga: "Keluarga lain",
  lainnya: "Lainnya",
};

export const labelRevisi: Record<string, string> = {
  diajukan: "Diajukan",
  disetujui: "Disetujui",
  ditolak: "Ditolak",
  selesai: "Selesai",
};
