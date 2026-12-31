import "server-only";
import nodemailer from "nodemailer";
import { htmlDariTeks } from "@/lib/email-html";
import { siteName } from "@/lib/site";

export type Email = { ke: string; subjek: string; teks: string };

/**
 * `gangguan` berarti masalahnya di layanan email (sandi salah, kuota habis, tidak
 * terhubung), bukan di email ini. Email berikutnya juga akan gagal.
 */
export type HasilPengirim = { ok: true } | { ok: false; gangguan: boolean; alasan: string };

export type Pengirim = { kirim: (e: Email) => Promise<HasilPengirim>; tutup: () => void };

const isi = (nama: string) => process.env[nama]?.trim() ?? "";

/** SMTP didahulukan. Resend baru bisa dipakai setelah punya domain sendiri. */
export function penyediaEmail(): "smtp" | "resend" | null {
  if (isi("SMTP_USER") && isi("SMTP_PASS")) return "smtp";
  if (isi("RESEND_API_KEY") && isi("EMAIL_FROM")) return "resend";
  return null;
}

const KODE_GANGGUAN = new Set([
  "EAUTH", "ENOAUTH", "EOAUTH2", "ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS", "ETLS", "EPROXY",
  "ECONNREFUSED", "ECONNRESET", "ENOTFOUND",
]);

/** Terjemahkan galat SMTP tanpa menyalin alamat penerima ke log atau database. */
export function bacaGalatSmtp(galat: unknown): Extract<HasilPengirim, { ok: false }> {
  const g = (galat ?? {}) as { code?: string; responseCode?: number; response?: string };
  if (/5\.4\.5|quota|sending limit/i.test(g.response ?? "")) {
    return { ok: false, gangguan: true, alasan: "Batas kirim harian akun email sudah habis" };
  }
  if (g.code === "EAUTH") {
    return { ok: false, gangguan: true, alasan: "Akun email menolak masuk. Periksa alamat dan sandi aplikasinya" };
  }
  if (KODE_GANGGUAN.has(g.code ?? "") || g.responseCode === 421 || g.responseCode === 454) {
    return { ok: false, gangguan: true, alasan: `Server email tidak bisa dihubungi (${g.code ?? g.responseCode})` };
  }
  return { ok: false, gangguan: false, alasan: `Email ditolak (${g.responseCode ?? g.code ?? "tanpa kode"})` };
}

function pengirimSmtp(): Pengirim {
  const user = isi("SMTP_USER");
  const host = isi("SMTP_HOST") || "smtp.gmail.com";
  const port = Number(isi("SMTP_PORT")) || 465;
  const lokal = host === "127.0.0.1" || host === "localhost";
  const kurir = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    // Sandi tidak pernah dikirim tanpa enkripsi, kecuali ke server uji di komputer ini.
    requireTLS: !lokal,
    ignoreTLS: lokal,
    // Google menampilkan sandi aplikasi dengan spasi.
    auth: { user, pass: isi("SMTP_PASS").replace(/\s/g, "") },
    pool: true,
    maxConnections: 1,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  const from = isi("EMAIL_FROM") || { name: siteName, address: user };
  return {
    async kirim(e) {
      try {
        await kurir.sendMail({ from, to: { name: "", address: e.ke }, subject: e.subjek, text: e.teks, html: htmlDariTeks(e.teks) });
        return { ok: true };
      } catch (galat) {
        return bacaGalatSmtp(galat);
      }
    },
    tutup: () => kurir.close(),
  };
}

function pengirimResend(): Pengirim {
  return {
    async kirim(e) {
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${isi("RESEND_API_KEY")}`, "Content-Type": "application/json" },
          body: JSON.stringify({ from: isi("EMAIL_FROM"), to: [e.ke], subject: e.subjek, text: e.teks, html: htmlDariTeks(e.teks) }),
          signal: AbortSignal.timeout(20_000),
        });
        if (res.ok) return { ok: true };
        const gangguan = [401, 403, 429].includes(res.status) || res.status >= 500;
        return { ok: false, gangguan, alasan: `Resend menolak (${res.status})` };
      } catch {
        return { ok: false, gangguan: true, alasan: "Resend tidak bisa dihubungi" };
      }
    },
    tutup: () => {},
  };
}

/** Panggil `tutup` setelah selesai supaya sambungannya tidak menggantung. */
export function bukaPengirim(): Pengirim | null {
  const penyedia = penyediaEmail();
  return penyedia === "smtp" ? pengirimSmtp() : penyedia === "resend" ? pengirimResend() : null;
}
