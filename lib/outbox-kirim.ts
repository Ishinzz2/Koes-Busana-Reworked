import "server-only";
import { sanityServerClient } from "@/sanity/lib/server";
import { kirimEmailLangsung } from "@/lib/mailer";
import { logger } from "@/lib/logger";

const MAKS_PER_JALAN = 20;
const MAKS_PERCOBAAN = 5;

type Antrean = {
  _id: string;
  tujuan: string;
  subjek: string;
  isi: string;
  percobaan?: number | null;
};

/**
 * Kirim email yang menunggu di outbox. Dijalankan segera setelah pesanan
 * berubah, dan sekali lagi oleh cron harian untuk yang sempat gagal.
 */
export async function prosesOutbox(): Promise<{ terkirim: number; gagal: number }> {
  const antrean = await sanityServerClient.fetch<Antrean[]>(
    `*[_type == "notification" && status == "pending"] | order(createdAt asc) [0...$batas] {
      _id, tujuan, subjek, isi, percobaan
    }`,
    { batas: MAKS_PER_JALAN }
  );

  let terkirim = 0;
  for (const n of antrean) {
    const percobaan = (n.percobaan ?? 0) + 1;
    const hasil = await kirimEmailLangsung({ ke: n.tujuan, subjek: n.subjek, teks: n.isi });
    if (hasil.ok) terkirim += 1;
    await sanityServerClient
      .patch(n._id)
      .set(
        hasil.ok
          ? { status: "terkirim", sentAt: new Date().toISOString(), percobaan }
          : {
              percobaan,
              status: percobaan >= MAKS_PERCOBAAN ? "gagal" : "pending",
              error: hasil.alasan ?? "gagal mengirim",
            }
      )
      .commit();
  }
  const ringkasan = { terkirim, gagal: antrean.length - terkirim };
  if (antrean.length > 0) logger.info("Outbox diproses", ringkasan);
  return ringkasan;
}
