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
