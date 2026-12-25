// Daftar warna produk untuk filter katalog. Modul murni: dipakai klien, server, dan Studio.

export const WARNA = [
  { nama: "Putih", hex: "#ffffff" },
  { nama: "Krem", hex: "#e8dcc4" },
  { nama: "Cokelat", hex: "#8b6b4a" },
  { nama: "Hitam", hex: "#1f1f1f" },
  { nama: "Abu-abu", hex: "#7d7f80" },
  { nama: "Biru", hex: "#7fa6d1" },
  { nama: "Biru tua", hex: "#1f3355" },
  { nama: "Hijau", hex: "#76805a" },
  { nama: "Kuning", hex: "#e2b93b" },
  { nama: "Oranye", hex: "#d9803a" },
  { nama: "Merah", hex: "#b3322c" },
  { nama: "Merah muda", hex: "#e3a5ad" },
  { nama: "Ungu", hex: "#7b5b8c" },
] as const;

export const NAMA_WARNA: readonly string[] = WARNA.map((w) => w.nama);
