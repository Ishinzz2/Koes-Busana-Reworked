import "server-only";
import { logger } from "@/lib/logger";
import { antreNotifikasi } from "@/lib/outbox";
import { bukaPengirim, type Email, type HasilPengirim } from "@/lib/pengirim-email";
import { siteUrl } from "@/lib/site";
import { modeLokal } from "@/sanity/lib/konfigurasi";

/** Kirim satu email sekarang juga, tanpa antrean. */
export async function kirimEmailLangsung(email: Email): Promise<HasilPengirim> {
  const pengirim = bukaPengirim();
  if (!pengirim) return { ok: false, gangguan: true, alasan: "Email belum diatur" };
  try {
    return await pengirim.kirim(email);
  } finally {
    pengirim.tutup();
  }
}

/** Kirim sekarang; bila gagal, simpan di antrean supaya dicoba lagi. */
export async function kirimEmail(
  input: Email & { peristiwa: "reset_sandi" | "verifikasi_email" }
): Promise<{ terkirim: boolean }> {
  const { peristiwa, ...email } = input;
  const hasil = await kirimEmailLangsung(email);
  if (hasil.ok) {
    logger.info("Email terkirim", { peristiwa });
    return { terkirim: true };
  }
  await antreNotifikasi({ kanal: "email", tujuan: email.ke, subjek: email.subjek, isi: email.teks, peristiwa });
  // Mode lokal tidak punya email sungguhan; tampilkan isinya di terminal
  // supaya tautan verifikasi dan reset sandi tetap bisa dicoba.
  if (modeLokal) console.info(`\n[email] ${email.subjek}\n${email.teks}\n`);
  logger.warn("Email belum terkirim, masuk antrean", { peristiwa, alasan: hasil.alasan });
  return { terkirim: false };
}

/** URL absolut untuk tautan di dalam email. */
export const tautanAbsolut = (path: string) => `${siteUrl}${path}`;
