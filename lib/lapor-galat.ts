import "server-only";
import { createHash } from "node:crypto";
import { logger } from "@/lib/logger";
import { emailProviderSiap } from "@/lib/outbox";
import { prosesOutbox } from "@/lib/outbox-kirim";
import { ambilPengaturan } from "@/lib/pengaturan-server";
import { siteUrl } from "@/lib/site";
import { idPrivat } from "@/sanity/lib/privat";
import { modeLokal, sanityServerClient } from "@/sanity/lib/server";

const MAKS_PER_HARI = 10;

/**
 * Kabari admin lewat email saat website error. Sumber yang sama hanya dikabarkan sekali
 * sehari, dan totalnya dibatasi, supaya satu gangguan tidak memenuhi kotak masuk.
 */
export async function laporkanGalat(sumber: string, galat: unknown): Promise<void> {
  if (modeLokal || process.env.NODE_ENV !== "production") return;
  try {
    const hari = new Date().toISOString().slice(0, 10);
    const { emailAdmin } = await ambilPengaturan();
    const data = await sanityServerClient.fetch<{ admin: string[]; jumlah: number }>(
      `{ "admin": *[_type == "user" && role == "admin" && defined(email)][0...5].email,
         "jumlah": count(*[_type == "notification" && peristiwa == "galat_sistem" && createdAt >= $hari]) }`,
      { hari }
    );
    const tujuan = emailAdmin.length ? emailAdmin : data.admin;
    if (tujuan.length === 0 || data.jumlah >= MAKS_PER_HARI) return;
    const pesan = (galat instanceof Error ? galat.message : String(galat)).slice(0, 300);
    for (const ke of tujuan) {
      const kunci = createHash("sha256").update(`${hari}:${sumber}:${ke}`).digest("hex").slice(0, 32);
      await sanityServerClient.createIfNotExists({
        _id: idPrivat("notification", `galat-${kunci}`),
        _type: "notification",
        kanal: "email",
        tujuan: ke,
        subjek: "Website Koes Busana mengalami gangguan",
        isi: `Ada bagian website yang gagal: ${sumber}.\n\nRincian teknis: ${pesan}\n\nGangguan yang sama hanya dikabarkan sekali sehari. Teruskan email ini ke pengelola website.\n\nBuka panel admin: ${siteUrl}/admin`,
        peristiwa: "galat_sistem",
        status: "pending",
        percobaan: 0,
        createdAt: new Date().toISOString(),
      });
    }
    if (emailProviderSiap()) await prosesOutbox();
  } catch (g) {
    logger.warn("Gagal mengabarkan galat", { pesan: g instanceof Error ? g.message : String(g) });
  }
}
