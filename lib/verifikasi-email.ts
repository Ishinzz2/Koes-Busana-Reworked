import "server-only";
import { terbitkanToken } from "@/lib/auth-tokens";
import { logger } from "@/lib/logger";
import { kirimEmail, tautanAbsolut } from "@/lib/mailer";

/** Kirim tautan verifikasi. Kegagalan email tidak menggagalkan pendaftaran. */
export async function kirimVerifikasiEmail(userId: string, email: string): Promise<boolean> {
  try {
    const token = await terbitkanToken(userId, "verifikasi_email");
    const tautan = `${tautanAbsolut("/verifikasi-email")}?token=${encodeURIComponent(token)}`;
    const { terkirim } = await kirimEmail({
      ke: email,
      subjek: "Verifikasi email Koes Busana",
      teks: `Satu langkah lagi untuk mengaktifkan email akun Koes Busana Anda.\n\nVerifikasi email: ${tautan}\n\nTautan berlaku 24 jam dan hanya bisa dipakai satu kali.`,
      peristiwa: "verifikasi_email",
    });
    return terkirim;
  } catch (galat) {
    logger.error("Gagal mengirim verifikasi email", {
      userId,
      pesan: galat instanceof Error ? galat.message : String(galat),
    });
    return false;
  }
}
