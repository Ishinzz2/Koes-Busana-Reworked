import "server-only";
import { createHmac } from "node:crypto";
import { logger } from "@/lib/logger";
import { cekRateLimit, rateLimitTerdistribusi, type HasilRateLimit } from "@/lib/rate-limit";
import { idPrivat } from "@/sanity/lib/privat";
import { sanityServerClient } from "@/sanity/lib/server";

/**
 * Pembatas untuk masuk, daftar, dan lupa sandi, yang berlaku di semua server walaupun
 * Upstash belum diatur. Hitungannya disimpan di database per jendela waktu.
 *
 * Memori proses diperiksa lebih dulu, jadi banjir permintaan tidak sampai ke database.
 * Kuncinya (berisi IP atau email) hanya disimpan sebagai HMAC.
 */
export async function cekRateLimitTahan(kunci: string, batas: number, jendelaMs: number): Promise<HasilRateLimit> {
  const cepat = await cekRateLimit(kunci, batas, jendelaMs);
  if (!cepat.boleh || rateLimitTerdistribusi()) return cepat;
  const sekarang = Date.now();
  const slot = Math.floor(sekarang / jendelaMs);
  const sampai = (slot + 1) * jendelaMs;
  const _id = idPrivat(
    "rateLimit",
    createHmac("sha256", process.env.AUTH_SECRET || "lokal").update(`${slot}:${kunci}`).digest("hex")
  );
  try {
    await sanityServerClient.createIfNotExists({
      _id,
      _type: "rateLimit",
      jumlah: 0,
      sampai: new Date(sampai).toISOString(),
    });
    const { jumlah } = (await sanityServerClient.patch(_id).inc({ jumlah: 1 }).commit()) as unknown as { jumlah: number };
    if (jumlah > batas) {
      return { ...cepat, boleh: false, sisa: 0, resetDetik: Math.max(1, Math.ceil((sampai - sekarang) / 1000)) };
    }
  } catch (galat) {
    // Batas di memori tetap berlaku.
    logger.warn("Pembatas di database gagal", { pesan: galat instanceof Error ? galat.message : String(galat) });
  }
  return cepat;
}
