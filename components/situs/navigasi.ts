export const menuUtama: { label: string; href: string; kategori?: string }[] = [
  { label: "Pria", href: "/katalog?kategori=pria", kategori: "pria" },
  { label: "Wanita", href: "/katalog?kategori=wanita", kategori: "wanita" },
  { label: "Anak", href: "/katalog?kategori=anak", kategori: "anak" },
  { label: "Seragam", href: "/katalog?kategori=seragam", kategori: "seragam" },
  { label: "Koleksi", href: "/katalog" },
  { label: "Custom", href: "/desain-custom" },
  { label: "Layanan", href: "/layanan" },
];

export const menuInformasi = [
  { label: "Tentang kami", href: "/tentang" },
  { label: "Panduan ukuran", href: "/panduan-ukuran" },
  { label: "Lokasi toko", href: "/lokasi" },
  { label: "Syarat dan ketentuan", href: "/syarat" },
  { label: "Kebijakan privasi", href: "/privasi" },
];

/** Judul dan tombol kembali pada header ponsel di halaman turunan. */
const halamanTurunan: [awalan: string, judul: string, kembali: string][] = [
  ["/katalog/", "Detail", "/katalog"],
  ["/katalog", "Katalog", "/"],
  ["/desain-custom", "Desain custom", "/"],
  ["/wishlist", "Wishlist", "/"],
  ["/pesanan-saya/", "Detail pesanan", "/pesanan-saya"],
  ["/pesanan-saya", "Pesanan saya", "/akun"],
  ["/pesanan", "Form Pemesanan", "/katalog"],
  ["/invoice/", "Invoice", "/pesanan-saya"],
  ["/simulasi-bayar", "Pembayaran", "/pesanan-saya"],
  ["/profil-ukuran", "Profil ukuran", "/akun"],
  ["/akun", "Akun", "/"],
  ["/layanan", "Layanan", "/"],
  ["/tentang", "Tentang", "/"],
  ["/lokasi", "Lokasi", "/"],
  ["/syarat", "Syarat", "/"],
  ["/privasi", "Privasi", "/"],
  ["/panduan-ukuran", "Panduan ukuran", "/"],
  ["/masuk", "Masuk", "/"],
  ["/daftar", "Daftar", "/masuk"],
  ["/lupa-sandi", "Lupa sandi", "/masuk"],
  ["/reset-sandi", "Sandi baru", "/masuk"],
  ["/verifikasi-email", "Verifikasi", "/akun"],
];

export function infoTurunan(pathname: string) {
  const cocok = halamanTurunan.find(([awalan]) => pathname.startsWith(awalan));
  return cocok ? { judul: cocok[1], kembali: cocok[2] } : null;
}

// Halaman yang tugasnya sudah selesai begitu ditinggalkan, jadi tidak dituju lagi.
const sekaliLewat = [
  "/masuk", "/daftar", "/lupa-sandi", "/reset-sandi", "/verifikasi-email",
  "/simulasi-bayar", "/admin", "/studio", "/api",
];

/**
 * Posisi halaman sebelumnya yang pantas dituju tombol kembali, atau -1 bila tidak ada.
 * Filter dan nomor halaman pada alamat yang sama dilewati supaya sekali tekan benar-benar keluar.
 */
export function indeksKembali(riwayat: string[], kini: string): number {
  const i = riwayat.findLastIndex((p) => p !== kini);
  if (i < 0) return -1;
  const asal = riwayat[i];
  const dariForm = asal === "/pesanan" || asal === "/desain-custom";
  // Panduan ukuran dibuka di tengah mengisi form, jadi boleh kembali ke form itu.
  if (dariForm) return kini === "/panduan-ukuran" || kini.startsWith("/katalog") ? i : -1;
  return sekaliLewat.some((s) => asal === s || asal.startsWith(`${s}/`)) ? -1 : i;
}
