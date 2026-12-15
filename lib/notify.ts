import "server-only";
import { after } from "next/server";
import { sanityServerClient } from "@/sanity/lib/server";
import { logger } from "@/lib/logger";
import { antreNotifikasi, emailProviderSiap, type PeristiwaNotifikasi } from "@/lib/outbox";
import { prosesOutbox } from "@/lib/outbox-kirim";

/**
 * Email ke pemilik pesanan. Pesan ditulis ke outbox lebih dulu lalu dikirim
 * setelah respons selesai, jadi gangguan email tidak menggagalkan transaksi.
 *
 * WhatsApp tidak dikirim otomatis karena butuh WhatsApp Business API; admin
 * mengirimnya lewat tombol berisi pesan siap pakai di halaman pesanan.
 */
export async function notifikasiPesanan(input: {
  orderId: string;
  peristiwa: PeristiwaNotifikasi;
  subjek: string;
  isi: string;
}): Promise<void> {
  try {
    const tujuan = await sanityServerClient.fetch<string | null>(
      `*[_type == "order" && _id == $id][0].user->email`,
      { id: input.orderId }
    );
    if (!tujuan) return;
    await antreNotifikasi({ kanal: "email", tujuan, ...input });
    if (emailProviderSiap()) after(prosesOutbox);
  } catch (galat) {
    logger.warn("Gagal mengantre notifikasi pesanan", {
      peristiwa: input.peristiwa,
      pesan: galat instanceof Error ? galat.message : String(galat),
    });
  }
}
