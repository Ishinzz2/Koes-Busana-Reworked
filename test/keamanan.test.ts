import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AKUN_CONTOH, hashSandi, idUserDari } from "@/data/contoh";
import { buatToken, umurSesi, verifyToken } from "@/lib/auth";
import { cariTokenSah, tandaiTokenDipakai, terbitkanToken } from "@/lib/auth-tokens";
import { bersihkanDataLama } from "@/lib/bersih";
import { asalPermintaanSah } from "@/lib/csrf";
import { resetRateLimitMemori } from "@/lib/rate-limit";
import { cekRateLimitTahan } from "@/lib/rate-limit-tahan";
import { galatSandi, hashPassword, verifyPassword } from "@/lib/sandi";
import { buatSecretTotp, kodeTotpSekarang, langkahTotp } from "@/lib/totp";
import { proxy } from "@/proxy";
import { sanityServerClient } from "@/sanity/lib/server";

let folder: string;
beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "koes-"));
  vi.stubEnv("KOES_FOLDER_DATA", folder);
  resetRateLimitMemori();
});
afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(folder, { recursive: true, force: true });
});

describe("kata sandi", () => {
  it("cocok dengan hash aplikasi dan hash skrip, dan menolak yang lain", async () => {
    for (const hash of [await hashPassword("jahit-rapi-92"), hashSandi("jahit-rapi-92")]) {
      expect(await verifyPassword("jahit-rapi-92", hash)).toBe(true);
      expect(await verifyPassword("jahit-rapi-93", hash)).toBe(false);
    }
  });

  it("tetap menghitung saat akun tidak ada", async () => {
    const ukur = async (hash?: string) => {
      const mulai = performance.now();
      await verifyPassword("apa-saja-123", hash);
      return performance.now() - mulai;
    };
    const ada = await ukur(await hashPassword("x-jahit-1"));
    expect(await ukur()).toBeGreaterThan(ada / 4);
  });

  it("menolak sandi yang mudah ditebak saja", () => {
    for (const s of ["pendek", "password123", "12345678", "aaaaaaaa", "Bismillah1", "qwerty123", "koesbusana1"]) {
      expect(galatSandi(s), s).not.toBeNull();
    }
    expect(galatSandi("sari.dewi99", "sari.dewi@contoh.test")).not.toBeNull();
    for (const s of ["jahit-rapi-92", "kemeja biru langit", "Sandi-lama-1x9"]) expect(galatSandi(s), s).toBeNull();
  });
});

describe("sesi", () => {
  it("membatasi umur sesi admin dan menolak token yang diubah", () => {
    expect(umurSesi("admin", true)).toBe(12 * 3600);
    expect(umurSesi("customer", true)).toBeGreaterThan(umurSesi("customer", false));
    const token = buatToken("privat.user.a", 2);
    expect(verifyToken(token)).toEqual({ uid: "privat.user.a", tv: 2 });
    const palsu = Buffer.from(JSON.stringify({ uid: "privat.user.b", exp: Date.now() + 1e6, tv: 0 })).toString("base64url");
    expect(verifyToken(`${palsu}.${token.split(".")[1]}`)).toBeNull();
    expect(verifyToken(buatToken("privat.user.a", 0, -1))).toBeNull();
  });

  it("mengenali langkah kode 2FA supaya tidak bisa dipakai dua kali", () => {
    const rahasia = buatSecretTotp();
    const waktu = 1_800_000_000_000;
    const langkah = langkahTotp(rahasia, kodeTotpSekarang(rahasia, waktu), waktu);
    expect(langkah).toBe(Math.floor(waktu / 30_000));
    expect(langkahTotp(rahasia, kodeTotpSekarang(rahasia, waktu), waktu + 30_000)).toBe(langkah);
    expect(langkahTotp(rahasia, kodeTotpSekarang(rahasia, waktu), waktu + 90_000)).toBeNull();
  });

  it("token reset hanya bisa dipakai satu dari dua permintaan bersamaan", async () => {
    const mentah = await terbitkanToken(idUserDari(AKUN_CONTOH.pelanggan.email), "reset_sandi");
    const [a, b] = await Promise.all([cariTokenSah(mentah, "reset_sandi"), cariTokenSah(mentah, "reset_sandi")]);
    const hasil = await Promise.all([tandaiTokenDipakai(a!), tandaiTokenDipakai(b!)]);
    expect(hasil.filter(Boolean)).toHaveLength(1);
    expect(await cariTokenSah(mentah, "reset_sandi")).toBeNull();
    expect(await cariTokenSah(mentah, "verifikasi_email")).toBeNull();
  });
});

describe("pembatas percobaan", () => {
  it("tetap menghitung walau permintaan pindah ke server lain", async () => {
    for (let i = 0; i < 3; i++) {
      expect((await cekRateLimitTahan("uji:1.2.3.4", 3, 3_600_000)).boleh).toBe(true);
      resetRateLimitMemori(); // server lain punya memori sendiri
    }
    expect((await cekRateLimitTahan("uji:1.2.3.4", 3, 3_600_000)).boleh).toBe(false);
    expect((await cekRateLimitTahan("uji:5.6.7.8", 3, 3_600_000)).boleh).toBe(true);
    const dok = await sanityServerClient.fetch<{ _id: string }[]>(`*[_type == "rateLimit"]`);
    expect(JSON.stringify(dok)).not.toContain("1.2.3.4");
    expect(dok.every((d) => d._id.startsWith("privat."))).toBe(true);
  });
});

describe("pembersihan data", () => {
  it("hanya menghapus data teknis yang sudah lama", async () => {
    const lama = "2020-01-01T00:00:00.000Z";
    const buat = (_type: string, isi: object) => sanityServerClient.create({ _type, ...isi });
    await buat("authToken", { expiresAt: lama });
    await buat("authToken", { expiresAt: "2099-01-01T00:00:00.000Z" });
    await buat("rateLimit", { sampai: lama });
    await buat("notification", { status: "terkirim", createdAt: lama });
    await buat("notification", { status: "pending", createdAt: lama });
    const hitung = () => sanityServerClient.fetch<number>(`count(*[_type in ["order", "user", "product", "payment"]])`);
    const sebelum = await hitung();
    expect(await bersihkanDataLama()).toBe(3);
    expect(await bersihkanDataLama()).toBe(0);
    expect(await hitung()).toBe(sebelum);
  });
});

describe("asal permintaan", () => {
  const dari = (h: Record<string, string>) =>
    asalPermintaanSah(new Request("https://toko.test/api", { method: "POST", headers: { host: "toko.test", ...h } }));

  it("hanya menerima permintaan dari situs sendiri", () => {
    expect(dari({ origin: "https://toko.test" })).toBe(true);
    expect(dari({ referer: "https://toko.test/akun" })).toBe(true);
    expect(dari({})).toBe(false);
    expect(dari({ origin: "https://jahat.test" })).toBe(false);
    expect(dari({ origin: "https://toko.test.jahat.test" })).toBe(false);
    expect(dari({ origin: "null", referer: "https://toko.test/" })).toBe(false);
    expect(dari({ origin: "https://toko.test", "sec-fetch-site": "cross-site" })).toBe(false);
  });
});

describe("header keamanan", () => {
  const minta = (alamat: string, headers = {}) => proxy(new NextRequest(`http://localhost${alamat}`, { headers }));
  const skrip = (r: Response) => /script-src [^;]*/.exec(r.headers.get("content-security-policy")!)![0];

  it("halaman pribadi memakai nonce baru tiap permintaan, tanpa unsafe-inline", () => {
    for (const p of ["/admin", "/admin/pesanan/KB-1", "/akun", "/masuk", "/invoice/KB-1"]) {
      expect(skrip(minta(p))).not.toContain("unsafe-inline");
      expect(skrip(minta(p))).not.toBe(skrip(minta(p)));
    }
    expect(skrip(minta("/katalog"))).toContain("'unsafe-inline'");
  });

  it("membuang nonce titipan pengunjung", () => {
    const r = minta("/katalog", { "content-security-policy": "script-src 'nonce-jahat'" });
    expect(r.headers.get("x-middleware-request-content-security-policy")).toBeNull();
  });

  it("tidak membocorkan token di alamat ke situs lain", () => {
    expect(minta("/reset-sandi?token=x").headers.get("referrer-policy")).toBe("same-origin");
  });
});
