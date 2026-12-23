export const siteName = "Koes Busana";
export const siteTagline = "Busana pilihan, sentuhan personal";
export const siteDescription =
  "Katalog dan jahit busana custom di Ciledug, Kota Tangerang. Pilih model, kirim ukuran, lalu pantau jahitannya sampai selesai.";

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
  /\/$/,
  ""
);

/**
 * Tautan dan peta tersemat Google Maps. Satu sumber supaya keduanya selalu
 * menunjuk tempat yang sama. NEXT_PUBLIC_MAPS_QUERY mengalahkan alamat toko.
 */
export function petaDari(alamat: string) {
  const q = encodeURIComponent(process.env.NEXT_PUBLIC_MAPS_QUERY?.trim() || alamat);
  return {
    petaTautan: `https://www.google.com/maps/search/?api=1&query=${q}`,
    petaSemat: `https://www.google.com/maps?q=${q}&z=16&hl=id&output=embed`,
  };
}

export function waLink(nomor: string, pesan = "") {
  const teks = pesan ? `?text=${encodeURIComponent(pesan)}` : "";
  return `https://wa.me/${nomor}${teks}`;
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
