import "server-only";
import { logger } from "@/lib/logger";
import { bukaPengirim } from "@/lib/pengirim-email";
import { sanityServerClient } from "@/sanity/lib/server";

const MAKS_PER_JALAN = 20;
const MAKS_PERCOBAAN = 5;
const MENIT = 60_000;
/** Jeda sebelum percobaan ke-2, 3, 4, dan 5. */
const JEDA = [10, 60, 240, 720].map((m) => m * MENIT);
const JAM = 60 * MENIT;

/** Setelah ini email tidak berguna lagi: tautannya mati atau kabarnya basi. */
const masaBerlaku = (peristiwa?: string | null) =>
  peristiwa === "reset_sandi" ? JAM : peristiwa === "verifikasi_email" ? 24 * JAM : 72 * JAM;

/** Tautan rahasia tidak perlu tertinggal di database setelah emailnya selesai diurus. */
const hapusTautan = (peristiwa?: string | null) =>
  peristiwa === "reset_sandi" || peristiwa === "verifikasi_email" ? { isi: "(tautan sudah dihapus)" } : {};

type Antrean = {
  _id: string;
  _rev: string;
  tujuan: string;
  subjek: string;
  isi: string;
  peristiwa?: string | null;
  percobaan?: number | null;
  createdAt: string;
};

/**
 * Kirim email yang menunggu di outbox. Dijalankan segera setelah pesanan berubah,
 * dan tiap jam oleh cron untuk yang sempat gagal.
 *
 * Tiap email diambil dulu dengan `ifRevisionId`, jadi dua proses yang berjalan
 * bersamaan tidak mengirim email yang sama. Bila proses mati di tengah jalan, email
 * itu dicoba lagi setelah jeda pertama.
 */
export async function prosesOutbox(): Promise<{ terkirim: number; gagal: number }> {
  const pengirim = bukaPengirim();
  if (!pengirim) return { terkirim: 0, gagal: 0 };
  let terkirim = 0;
  let gagal = 0;
  try {
    const antrean = await sanityServerClient.fetch<Antrean[]>(
      `*[_type == "notification" && status == "pending" && (!defined(cobaLagiAt) || cobaLagiAt <= $sekarang)]
        | order(createdAt asc) [0...$batas] { _id, _rev, tujuan, subjek, isi, peristiwa, percobaan, createdAt }`,
      { batas: MAKS_PER_JALAN, sekarang: new Date().toISOString() }
    );
    for (const n of antrean) {
      const basi = Date.now() - Date.parse(n.createdAt) > masaBerlaku(n.peristiwa);
      const nanti = (ms: number) => new Date(Date.now() + ms).toISOString();
      try {
        await sanityServerClient
          .patch(n._id)
          .ifRevisionId(n._rev)
          .set(basi ? { status: "gagal", error: "Kedaluwarsa sebelum terkirim", ...hapusTautan(n.peristiwa) } : { cobaLagiAt: nanti(JEDA[0]) })
          .commit();
      } catch {
        // Sedang dikirim proses lain.
        continue;
      }
      if (basi) {
        gagal += 1;
        continue;
      }
      const hasil = await pengirim.kirim({ ke: n.tujuan, subjek: n.subjek, teks: n.isi });
      const percobaan = (n.percobaan ?? 0) + (!hasil.ok && hasil.gangguan ? 0 : 1);
      await sanityServerClient
        .patch(n._id)
        .set(
          hasil.ok
            ? { status: "terkirim", sentAt: new Date().toISOString(), percobaan, ...hapusTautan(n.peristiwa) }
            : percobaan >= MAKS_PERCOBAAN
              ? { status: "gagal", percobaan, error: hasil.alasan, ...hapusTautan(n.peristiwa) }
              : { percobaan, error: hasil.alasan, cobaLagiAt: nanti(JEDA[Math.max(0, percobaan - 1)]) }
        )
        .commit();
      if (hasil.ok) {
        terkirim += 1;
        continue;
      }
      gagal += 1;
      // Layanan emailnya yang bermasalah; sisanya menunggu jadwal berikutnya.
      if (hasil.gangguan) {
        logger.error("Layanan email bermasalah", { alasan: hasil.alasan });
        break;
      }
    }
    if (antrean.length > 0) logger.info("Outbox diproses", { terkirim, gagal });
    return { terkirim, gagal };
  } finally {
    pengirim.tutup();
  }
}

/** Jumlah email tujuh hari terakhir untuk panel admin. */
export const ringkasanEmail = () =>
  sanityServerClient.fetch<{ terkirim: number; menunggu: number; gagal: number; galat: string | null }>(
    `{
      "terkirim": count(*[_type == "notification" && status == "terkirim" && createdAt > $sejak]),
      "menunggu": count(*[_type == "notification" && status == "pending"]),
      "gagal": count(*[_type == "notification" && status == "gagal" && createdAt > $sejak]),
      "galat": *[_type == "notification" && status in ["pending", "gagal"] && defined(error)] | order(createdAt desc) [0].error
    }`,
    { sejak: new Date(Date.now() - 7 * 24 * JAM).toISOString() }
  );
