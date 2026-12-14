import "server-only";
import { createHash, randomBytes } from "node:crypto";

/**
 * Token sekali pakai untuk reset kata sandi & verifikasi email.
 *
 * Prinsip:
 *  - token mentah hanya dikirim ke pengguna (lewat email), tidak pernah disimpan
 *  - yang disimpan hanya hash SHA-256, sehingga bocornya database tidak
 *    langsung memberi akses akun
 *  - token punya masa berlaku dan hanya boleh dipakai sekali
 */

export type JenisToken = "reset_sandi" | "verifikasi_email";

/** Masa berlaku token (menit). */
export const MASA_BERLAKU_MENIT: Record<JenisToken, number> = {
  reset_sandi: 60,
  verifikasi_email: 24 * 60,
};

/** 32 byte acak → base64url (aman untuk query string). */
export function buatTokenMentah(): string {
  return randomBytes(32).toString("base64url");
}

/** Hash deterministik untuk disimpan di database. */
export function hashToken(tokenMentah: string): string {
  return createHash("sha256").update(tokenMentah).digest("hex");
}

/** Waktu kedaluwarsa ISO-8601. */
export function kedaluwarsaPada(jenis: JenisToken, dari = Date.now()): string {
  return new Date(dari + MASA_BERLAKU_MENIT[jenis] * 60_000).toISOString();
}

/** Token dianggap sah bila belum dipakai dan belum kedaluwarsa. */
export function tokenMasihSah(token: {
  usedAt?: string | null;
  expiresAt?: string | null;
}, sekarang = Date.now()): boolean {
  if (token.usedAt) return false;
  if (!token.expiresAt) return false;
  const batas = new Date(token.expiresAt).getTime();
  if (!Number.isFinite(batas)) return false;
  return sekarang < batas;
}
