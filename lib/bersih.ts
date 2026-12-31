import "server-only";
import { logger } from "@/lib/logger";
import { sanityServerClient } from "@/sanity/lib/server";

const HARI = 24 * 3_600_000;

/**
 * Hapus data teknis yang tidak dipakai lagi: token yang sudah mati, hitungan pembatas,
 * dan email lama. Pesanan, pembayaran, dan akun tidak pernah disentuh.
 */
export async function bersihkanDataLama(): Promise<number> {
  const sekarang = Date.now();
  const id = await sanityServerClient.fetch<string[]>(
    `*[(_type == "authToken" && expiresAt < $kemarin)
      || (_type == "rateLimit" && sampai < $sekarang)
      || (_type == "notification" && status != "pending" && createdAt < $bulanLalu)][0...200]._id`,
    {
      sekarang: new Date(sekarang).toISOString(),
      kemarin: new Date(sekarang - HARI).toISOString(),
      bulanLalu: new Date(sekarang - 30 * HARI).toISOString(),
    }
  );
  if (id.length === 0) return 0;
  const tx = sanityServerClient.transaction();
  for (const i of id) tx.delete(i);
  await tx.commit();
  logger.info("Data teknis lama dihapus", { jumlah: id.length });
  return id.length;
}
