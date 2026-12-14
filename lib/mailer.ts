import "server-only";
import { logger } from "@/lib/logger";
import { modeLokal } from "@/sanity/lib/konfigurasi";
import { antreNotifikasi, emailProviderSiap } from "@/lib/outbox";

/**
 * Pengiriman email.
 *
 * Ada dua jalur yang sengaja dipisah:
 *  - `kirimEmail`  : dipakai request handler. Bila provider gagal, pesan masuk
 *                    outbox (dokumen `notification`) supaya tidak hilang.
 *  - `kirimEmailLangsung` : dipakai pekerja cron outbox. Tidak menulis outbox
 *                    baru (kalau gagal, dokumen yang sedang diproses yang
 *                    ditandai gagal + percobaan bertambah).
 *
 * Tidak ada klaim palsu "terkirim" bila provider belum dikonfigurasi.
 */
export type HasilKirim = { terkirim: boolean; alasan?: string };

const DARI = () =>
  process.env.EMAIL_FROM?.trim() || "Koes Busana <no-reply@koesbusana.id>";

async function panggilResend(input: {
  ke: string;
  subjek: string;
  teks: string;
}): Promise<{ ok: boolean; status: number; detail?: string }> {
  const kunci = process.env.RESEND_API_KEY?.trim();
  if (!kunci) return { ok: false, status: 0, detail: "tanpa-kunci" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + kunci,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: DARI(),
        to: [input.ke],
        subject: input.subjek,
        text: input.teks,
      }),
    });
    if (res.ok) return { ok: true, status: res.status };
    const detail = await res.text().catch(() => "");
    return { ok: false, status: res.status, detail: detail.slice(0, 200) };
  } catch (galat) {
    return {
      ok: false,
      status: 0,
      detail: galat instanceof Error ? galat.message : String(galat),
    };
  }
}

/** Kirim email dari request handler; gagal -> masuk outbox. */
export async function kirimEmail(input: {
  ke: string;
  subjek: string;
  teks: string;
  peristiwa: "reset_sandi" | "verifikasi_email";
}): Promise<HasilKirim> {
  if (!emailProviderSiap()) {
    await antreNotifikasi({
      kanal: "email",
      tujuan: input.ke,
      subjek: input.subjek,
      isi: input.teks,
      peristiwa: input.peristiwa,
    });
    // Mode lokal tidak punya email sungguhan; tampilkan isinya di terminal
    // supaya tautan verifikasi dan reset sandi tetap bisa dicoba.
    if (modeLokal) console.info(`\n[email] ${input.subjek}\n${input.teks}\n`);
    logger.info("Email masuk outbox (provider belum dikonfigurasi)", {
      peristiwa: input.peristiwa,
    });
    return { terkirim: false, alasan: "provider-belum-dikonfigurasi" };
  }

  const hasil = await panggilResend(input);
  if (hasil.ok) {
    logger.info("Email terkirim", { peristiwa: input.peristiwa });
    return { terkirim: true };
  }

  await antreNotifikasi({
    kanal: "email",
    tujuan: input.ke,
    subjek: input.subjek,
    isi: input.teks,
    peristiwa: input.peristiwa,
  });
  logger.warn("Provider email menolak/gagal, masuk outbox", {
    status: hasil.status,
    detail: hasil.detail,
  });
  return { terkirim: false, alasan: `provider-gagal-${hasil.status}` };
}

/** Kirim langsung tanpa menulis outbox baru (dipakai pekerja cron). */
export async function kirimEmailLangsung(input: {
  ke: string;
  subjek: string;
  teks: string;
}): Promise<{ ok: boolean; alasan?: string }> {
  if (!emailProviderSiap()) {
    return { ok: false, alasan: "provider-belum-dikonfigurasi" };
  }
  const hasil = await panggilResend(input);
  return hasil.ok ? { ok: true } : { ok: false, alasan: `provider-gagal-${hasil.status}` };
}

/** URL absolut untuk tautan di dalam email. */
export function tautanAbsolut(path: string): string {
  const dasar = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/$/,
    ""
  );
  return `${dasar}${path.startsWith("/") ? path : `/${path}`}`;
}
