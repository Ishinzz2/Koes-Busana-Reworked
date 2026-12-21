// Aturan berkas bukti pembayaran. Modul murni: dipakai klien, server, dan tes.

/** Batas ukuran berkas bukti: 1,5 MB. */
export const MAKS_BYTE_BUKTI = 1_500_000;
export const TIPE_BUKTI = ["image/png", "image/jpeg", "image/webp"];

export type EkstensiBukti = "png" | "jpg" | "webp";

function ascii(byte: Uint8Array, dari: number, sampai: number): string {
  return String.fromCharCode(...byte.subarray(dari, sampai));
}

/** Kenali gambar dari isinya. Nama berkas dan Content-Type bisa dipalsukan. */
export function kenaliGambar(byte: Uint8Array): EkstensiBukti | null {
  if (byte.length < 12) return null;
  if (byte[0] === 0x89 && ascii(byte, 1, 4) === "PNG") return "png";
  if (byte[0] === 0xff && byte[1] === 0xd8 && byte[2] === 0xff) return "jpg";
  if (ascii(byte, 0, 4) === "RIFF" && ascii(byte, 8, 12) === "WEBP") return "webp";
  return null;
}

/** Pemeriksaan awal di browser sebelum berkas dikirim. */
export function galatBerkas(berkas: { size: number; type: string }): string | null {
  if (!TIPE_BUKTI.includes(berkas.type)) return "Gunakan foto PNG, JPG, atau WebP.";
  if (berkas.size === 0) return "Berkas kosong. Pilih foto lain.";
  if (berkas.size > MAKS_BYTE_BUKTI) {
    const mb = (berkas.size / 1_000_000).toFixed(1).replace(".", ",");
    return `Ukuran foto maksimal 1,5 MB. Berkas ini ${mb} MB.`;
  }
  return null;
}

/** Lampiran revisi: jumlah gambar dan batas total, di bawah batas unggahan Vercel (4,5 MB). */
export const MAKS_GAMBAR_REVISI = 6;
export const MAKS_TOTAL_REVISI = 4_000_000;
