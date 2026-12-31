import "server-only";
import { sanityServerClient } from "@/sanity/lib/server";
import { logger } from "@/lib/logger";
import { penyediaEmail } from "@/lib/pengirim-email";

/**
 * Outbox notifikasi transaksional.
 *
 * Notifikasi TIDAK dikirim langsung dari request handler: kalau provider
 * sedang gagal, pengguna tetap harus mendapat pesanan yang sah. Karena itu
 * setiap peristiwa menulis satu dokumen `notification` (status `pending`),
 * lalu pekerja terpisah (`/api/cron/outbox`) mengirimkannya.
 */

export type Kanal = "email" | "whatsapp";

export type PeristiwaNotifikasi =
  | "pesanan_dibuat"
  | "harga_ditetapkan"
  | "target_ditetapkan"
  | "pembayaran_diverifikasi"
  | "pembayaran_ditolak"
  | "dana_dikembalikan"
  | "admin_pesanan_baru"
  | "admin_pengingat"
  | "galat_sistem"
  | "status_berubah"
  | "pesanan_selesai"
  | "reset_sandi"
  | "verifikasi_email";

export type MasukanNotifikasi = {
  kanal: Kanal;
  tujuan: string;
  subjek: string;
  isi: string;
  peristiwa: PeristiwaNotifikasi;
  orderId?: string | null;
};

/**
 * Tulis satu entri outbox. Kegagalan menulis TIDAK boleh menggagalkan
 * transaksi bisnis yang sudah sah — hanya dicatat di log.
 */
export async function antreNotifikasi(m: MasukanNotifikasi): Promise<void> {
  try {
    await sanityServerClient.create({
      _type: "notification",
      kanal: m.kanal,
      tujuan: m.tujuan,
      subjek: m.subjek,
      isi: m.isi,
      peristiwa: m.peristiwa,
      status: "pending",
      percobaan: 0,
      createdAt: new Date().toISOString(),
      ...(m.orderId
        ? { order: { _type: "reference", _ref: m.orderId } }
        : {}),
    });
  } catch (galat) {
    logger.warn("Gagal menulis outbox notifikasi", {
      peristiwa: m.peristiwa,
      pesan: galat instanceof Error ? galat.message : String(galat),
    });
  }
}

/** Apakah provider email sungguhan sudah dikonfigurasi. */
export const emailProviderSiap = () => penyediaEmail() !== null;
