import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/** Biaya scrypt sesuai anjuran OWASP: N=2^15, r=8, p=3. Sama dengan `hashSandi` di data/contoh.ts. */
const BIAYA = { N: 32_768, r: 8, p: 3 };
const LAMA = { N: 16_384, r: 8, p: 1 };
type Biaya = typeof BIAYA;

const turunkan = (sandi: string, garam: string, biaya: Biaya) =>
  new Promise<Buffer>((selesai, gagal) =>
    scrypt(sandi, garam, 64, { ...biaya, maxmem: 96 * 1024 * 1024 }, (galat, hasil) =>
      galat ? gagal(galat) : selesai(hasil)
    )
  );

export async function hashPassword(sandi: string): Promise<string> {
  const garam = randomBytes(16).toString("hex");
  return `scrypt2$${garam}$${(await turunkan(sandi, garam, BIAYA)).toString("hex")}`;
}

/**
 * Tanpa hash (akun tidak ada) perhitungannya tetap dijalankan, supaya lama respons
 * tidak membocorkan email mana yang terdaftar.
 */
export async function verifyPassword(sandi: string, tersimpan?: string | null): Promise<boolean> {
  const [algo, garam, hash] = (tersimpan ?? "").split("$");
  if (!["scrypt", "scrypt2"].includes(algo) || !garam || !hash) {
    await turunkan(sandi, "akun-tidak-ada", BIAYA);
    return false;
  }
  const harapan = Buffer.from(hash, "hex");
  const kandidat = await turunkan(sandi, garam, algo === "scrypt" ? LAMA : BIAYA);
  return kandidat.length === harapan.length && timingSafeEqual(kandidat, harapan);
}

/** Pola yang selalu dicoba pertama oleh penebak sandi. */
const UMUM =
  /^(?:password|passw0rd|sandi|rahasia|qwerty|qwertyuiop|asdfghjkl|zxcvbnm|admin|administrator|bismillah|sayang|indonesia|jakarta|tangerang|iloveyou|welcome|letmein|koesbusana|koes|busana|abcdefgh?i?j?)[\W\d_]*$/i;

/** Alasan sandi ditolak, atau null bila boleh dipakai. */
export function galatSandi(sandi: unknown, email = ""): string | null {
  if (typeof sandi !== "string" || sandi.length < 8) return "Kata sandi minimal 8 karakter";
  if (sandi.length > 200) return "Kata sandi maksimal 200 karakter";
  const kecil = sandi.toLowerCase();
  const nama = email.split("@")[0].toLowerCase();
  const berulang = new Set(kecil).size < 4;
  const berurutan = "01234567890123456789".includes(kecil) || "98765432109876543210".includes(kecil);
  if (berulang || berurutan || UMUM.test(sandi) || (nama.length >= 4 && kecil.replace(/[\W\d_]+$/, "") === nama)) {
    return "Kata sandi ini mudah ditebak. Pakai gabungan beberapa kata yang tidak umum.";
  }
  return null;
}
