import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// TOTP (RFC 6238) untuk 2FA akun admin. Base32 tanpa padding, SHA-1,
// 6 digit, langkah 30 detik — cocok dengan Google Authenticator / Authy.

const ALFABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(buf: Buffer): string {
  let bit = 0;
  let nilai = 0;
  let keluaran = "";
  for (const byte of buf) {
    nilai = (nilai << 8) | byte;
    bit += 8;
    while (bit >= 5) {
      keluaran += ALFABET[(nilai >>> (bit - 5)) & 31];
      bit -= 5;
    }
  }
  if (bit > 0) keluaran += ALFABET[(nilai << (5 - bit)) & 31];
  return keluaran;
}

export function base32Decode(teks: string): Buffer {
  const bersih = teks.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bit = 0;
  let nilai = 0;
  const keluaran: number[] = [];
  for (const ch of bersih) {
    const idx = ALFABET.indexOf(ch);
    if (idx < 0) continue;
    nilai = (nilai << 5) | idx;
    bit += 5;
    if (bit >= 8) {
      keluaran.push((nilai >>> (bit - 8)) & 0xff);
      bit -= 8;
    }
  }
  return Buffer.from(keluaran);
}

export function buatSecretTotp(): string {
  return base32Encode(randomBytes(20)); // 160 bit, standar RFC 4226
}

function kodePada(detik: number, rahasia: Buffer): string {
  const langkah = Math.floor(detik / 30);
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(langkah / 2 ** 32), 0);
  buf.writeUInt32BE(langkah >>> 0, 4);
  const hmac = createHmac("sha1", rahasia).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const kode =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(kode % 1_000_000).padStart(6, "0");
}

/** Kode 6 digit untuk waktu sekarang (dipakai juga oleh skrip uji). */
export function kodeTotpSekarang(secret: string, waktuMs = Date.now()): string {
  return kodePada(Math.floor(waktuMs / 1000), base32Decode(secret));
}

/**
 * Verifikasi kode dengan toleransi satu langkah ke belakang/maju
 * (perbedaan jam perangkat maksimal ~30 detik).
 */
export const verifikasiTotp = (secret: string, kode: unknown, waktuMs = Date.now()) =>
  langkahTotp(secret, kode, waktuMs) !== null;

/**
 * Nomor langkah 30 detik dari kode yang cocok, atau null. Disimpan setelah dipakai
 * supaya kode yang terlihat orang lain tidak bisa dipakai kedua kalinya.
 */
export function langkahTotp(secret: string, kode: unknown, waktuMs = Date.now()): number | null {
  if (typeof kode !== "string") return null;
  const bersih = kode.replace(/\s/g, "");
  if (!/^\d{6}$/.test(bersih)) return null;
  const rahasia = base32Decode(secret);
  if (rahasia.length === 0) return null;
  const dasar = Math.floor(waktuMs / 1000);
  for (const geser of [-1, 0, 1]) {
    const kandidat = kodePada(dasar + geser * 30, rahasia);
    const a = Buffer.from(kandidat);
    const b = Buffer.from(bersih);
    if (a.length === b.length && timingSafeEqual(a, b)) return Math.floor(dasar / 30) + geser;
  }
  return null;
}

export function otpauthUrl(input: {
  secret: string;
  akun: string;
  issuer?: string;
}): string {
  const issuer = input.issuer ?? "Koes Busana";
  const label = encodeURIComponent(`${issuer}:${input.akun}`);
  const params = new URLSearchParams({
    secret: input.secret,
    issuer,
    algorithm: "SHA1",
    digits: "6",
    period: "30",
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}
