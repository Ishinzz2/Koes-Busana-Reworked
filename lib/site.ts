import { modeLokal } from "@/sanity/lib/konfigurasi";

export const siteName = "Koes Busana";
export const siteTagline = "Busana pilihan, sentuhan personal";
export const siteDescription =
  "Katalog dan jahit busana custom di Ciledug, Kota Tangerang. Pilih model, kirim ukuran, lalu pantau jahitannya sampai selesai.";

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
  /\/$/,
  ""
);

export const toko = {
  alamat: "Ciledug, Kota Tangerang",
  alamatLengkap:
    process.env.NEXT_PUBLIC_ALAMAT_TOKO?.trim() ||
    "Jl. H. Bilin No.6, RT.002/RW.005, Paninggilan Utara, Kec. Ciledug, Kota Tangerang, Banten 15153",
  jam: "Senin–Sabtu, 09.00–17.00",
  ringkas: "Ciledug, Kota Tangerang · Senin–Sabtu 09.00–17.00",
};

/**
 * Titik workshop di Google Maps. Satu sumber untuk tautan dan peta tersemat
 * supaya keduanya selalu menunjuk tempat yang sama.
 */
export const petaQuery =
  process.env.NEXT_PUBLIC_MAPS_QUERY?.trim() || `${siteName}, ${toko.alamatLengkap}`;
export const petaTautan = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(petaQuery)}`;
export const petaSemat = `https://www.google.com/maps?q=${encodeURIComponent(petaQuery)}&z=16&hl=id&output=embed`;

/**
 * Rekening tujuan transfer. Di luar mode lokal wajib diisi; tanpa itu metode
 * transfer disembunyikan supaya pelanggan tidak mengirim uang ke rekening contoh.
 */
const bank = process.env.NEXT_PUBLIC_BANK_NAMA?.trim();
const nomorRekening = process.env.NEXT_PUBLIC_BANK_NOMOR?.trim();
const atasNama = process.env.NEXT_PUBLIC_BANK_ATAS_NAMA?.trim();

export const rekening =
  bank && nomorRekening && atasNama
    ? { bank, nomor: nomorRekening, atasNama, contoh: false }
    : modeLokal
      ? { bank: "BCA", nomor: "1234567890", atasNama: "Koes Busana", contoh: true }
      : null;

// Nomor WhatsApp format internasional tanpa tanda plus, misalnya 6281200000000.
// Bila kosong, tombol WhatsApp disembunyikan.
const nomorMentah = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
export const whatsappNumber = nomorMentah.length >= 10 ? nomorMentah : null;

export function waLink(pesan = "") {
  const teks = pesan ? `?text=${encodeURIComponent(pesan)}` : "";
  return `https://wa.me/${whatsappNumber}${teks}`;
}

/** "6281234567890" menjadi "+62 812-3456-7890". */
export function formatNomorWa(nomor: string) {
  const asli = nomor.replace(/\D/g, "");
  if (asli.length < 3) return nomor;
  const digit = asli.replace(/^0/, "62");
  const sisa = digit.slice(2);
  const bagian = [sisa.slice(0, 3), sisa.slice(3, 7), sisa.slice(7)].filter(Boolean);
  return `+${digit.slice(0, 2)} ${bagian.join("-")}`;
}
