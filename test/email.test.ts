import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { htmlDariTeks } from "@/lib/email-html";
import { kirimEmail } from "@/lib/mailer";
import { antreNotifikasi, type PeristiwaNotifikasi } from "@/lib/outbox";
import { prosesOutbox, ringkasanEmail } from "@/lib/outbox-kirim";
import { bacaGalatSmtp, penyediaEmail } from "@/lib/pengirim-email";
import { siteUrl } from "@/lib/site";
import { sanityServerClient } from "@/sanity/lib/server";
import { bukaServerEmail } from "./server-email-uji";

let folder: string;
let server: Awaited<ReturnType<typeof bukaServerEmail>>;

async function pakaiServer(opsi?: Parameters<typeof bukaServerEmail>[0]) {
  server?.tutup();
  server = await bukaServerEmail(opsi);
  vi.stubEnv("SMTP_PORT", String(server.port));
}
beforeEach(async () => {
  folder = mkdtempSync(path.join(tmpdir(), "koes-"));
  vi.stubEnv("KOES_FOLDER_DATA", folder);
  vi.stubEnv("SMTP_HOST", "127.0.0.1");
  vi.stubEnv("SMTP_USER", "toko@contoh.test");
  vi.stubEnv("SMTP_PASS", "abcd efgh ijkl mnop");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("EMAIL_FROM", "");
  await pakaiServer({ sandi: "abcdefghijklmnop" });
});
afterEach(() => {
  server.tutup();
  vi.unstubAllEnvs();
  rmSync(folder, { recursive: true, force: true });
});

const antre = (tujuan: string, peristiwa: PeristiwaNotifikasi = "status_berubah") =>
  antreNotifikasi({ kanal: "email", tujuan, subjek: "Kabar", isi: "Isi", peristiwa });
const isiAntrean = () =>
  sanityServerClient.fetch<{ _id: string; status: string; percobaan: number; error?: string; cobaLagiAt?: string }[]>(
    `*[_type == "notification"] | order(createdAt asc){ _id, status, percobaan, error, cobaLagiAt }`
  );

describe("pengiriman email", () => {
  it("mengirim langsung dan menerima sandi aplikasi yang memakai spasi", async () => {
    const hasil = await kirimEmail({ ke: "a@contoh.test", subjek: "Halo", teks: "Isi", peristiwa: "reset_sandi" });
    expect(hasil.terkirim).toBe(true);
    expect(server.pesan[0].ke).toBe("a@contoh.test");
    expect(server.pesan[0].isi).toContain("From: Koes Busana <toko@contoh.test>");
    expect(await isiAntrean()).toHaveLength(0);
  });

  it("menyimpan email di antrean bila gagal, lalu mengirimnya setelah pulih", async () => {
    await pakaiServer({ sandi: "lain" });
    expect((await kirimEmail({ ke: "a@contoh.test", subjek: "H", teks: "I", peristiwa: "reset_sandi" })).terkirim).toBe(false);
    await pakaiServer();
    expect(await prosesOutbox()).toEqual({ terkirim: 1, gagal: 0 });
    expect((await isiAntrean())[0].status).toBe("terkirim");
  });

  it("tidak mengirim dobel saat dua proses berjalan bersamaan", async () => {
    for (let i = 0; i < 4; i++) await antre(`p${i}@contoh.test`);
    const hasil = await Promise.all([prosesOutbox(), prosesOutbox()]);
    expect(hasil[0].terkirim + hasil[1].terkirim).toBe(4);
    expect(server.pesan.map((p) => p.ke).sort()).toEqual([0, 1, 2, 3].map((i) => `p${i}@contoh.test`));
  });

  it("berhenti saat akun email bermasalah tanpa menghabiskan percobaan", async () => {
    await pakaiServer({ sandi: "lain" });
    await antre("a@contoh.test");
    await antre("b@contoh.test");
    expect(await prosesOutbox()).toEqual({ terkirim: 0, gagal: 1 });
    const [a, b] = await isiAntrean();
    expect(a).toMatchObject({ status: "pending", percobaan: 0, error: expect.stringContaining("menolak masuk") });
    expect(b.error ?? null).toBeNull();
    expect(await ringkasanEmail()).toMatchObject({ menunggu: 2, gagal: 0 });
  });

  it("satu alamat yang ditolak tidak menahan email lain, dan menyerah setelah lima kali", async () => {
    await pakaiServer({ tolakPenerima: "salah@contoh.test" });
    await antre("salah@contoh.test");
    await antre("benar@contoh.test");
    expect(await prosesOutbox()).toEqual({ terkirim: 1, gagal: 1 });
    const [salah] = await isiAntrean();
    expect(salah).toMatchObject({ status: "pending", percobaan: 1 });
    expect(Date.parse(salah.cobaLagiAt!)).toBeGreaterThan(Date.now());
    expect(await prosesOutbox()).toEqual({ terkirim: 0, gagal: 0 });
    for (let i = 0; i < 4; i++) {
      await sanityServerClient.patch(salah._id).set({ cobaLagiAt: "2020-01-01T00:00:00.000Z" }).commit();
      await prosesOutbox();
    }
    expect((await isiAntrean())[0]).toMatchObject({ status: "gagal", percobaan: 5 });
  });

  it("tidak mengirim tautan reset yang sudah mati", async () => {
    await antre("a@contoh.test", "reset_sandi");
    await antre("b@contoh.test");
    const lama = new Date(Date.now() - 2 * 3_600_000).toISOString();
    for (const n of await isiAntrean()) await sanityServerClient.patch(n._id).set({ createdAt: lama }).commit();
    expect(await prosesOutbox()).toEqual({ terkirim: 1, gagal: 1 });
    expect(server.pesan.map((p) => p.ke)).toEqual(["b@contoh.test"]);
  });
});

describe("penyedia email", () => {
  it("mendahulukan SMTP, dan Resend butuh alamat pengirim", () => {
    expect(penyediaEmail()).toBe("smtp");
    vi.stubEnv("SMTP_PASS", "");
    vi.stubEnv("RESEND_API_KEY", "re_x");
    expect(penyediaEmail()).toBeNull();
    vi.stubEnv("EMAIL_FROM", "Toko <a@contoh.test>");
    expect(penyediaEmail()).toBe("resend");
  });

  it("mengenali kuota harian habis dan tidak menyalin alamat penerima", () => {
    expect(bacaGalatSmtp({ responseCode: 550, response: "550-5.4.5 Daily user sending limit exceeded" }).gangguan).toBe(true);
    const ditolak = bacaGalatSmtp({ code: "EENVELOPE", responseCode: 550, response: "550 <a@contoh.test> tidak ada" });
    expect(ditolak).toEqual({ ok: false, gangguan: false, alasan: "Email ditolak (550)" });
  });
});

describe("tampilan email", () => {
  it("mengubah tautan situs menjadi tombol dan meloloskan HTML", () => {
    const html = htmlDariTeks(`Halo <b>Budi</b>\n\nBuka pesanan: ${siteUrl}/pesanan-saya/KB-1`);
    expect(html).toContain("Halo &lt;b&gt;Budi&lt;/b&gt;");
    expect(html).toContain(`<a href="${siteUrl}/pesanan-saya/KB-1"`);
  });

  it("tidak membuat tombol ke situs lain", () => {
    expect(htmlDariTeks(`Bayar di sini: https://jahat.test/x`)).not.toContain("<a ");
    expect(htmlDariTeks(`Bayar: ${siteUrl}.jahat.test/x`)).not.toContain("<a ");
  });
});
