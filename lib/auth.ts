import "server-only";
import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";
import type { Alamat } from "@/lib/tipe";
import { modeLokal, sanityServerClient } from "@/sanity/lib/server";

// Mode lokal boleh jalan tanpa .env.local; kunci tetap ini tidak pernah dipakai
// saat Sanity dikonfigurasi atau di Vercel.
const secret =
  process.env.AUTH_SECRET?.trim() ||
  (modeLokal && !process.env.VERCEL ? "kunci-khusus-mode-lokal-koes-busana" : "");
export const authConfigured = secret.length >= 16;

const COOKIE_NAME = "koes_session";
const SESSION_DETIK = 7 * 24 * 60 * 60; // 7 hari

export type UserSesi = {
  _id: string;
  name: string;
  email: string;
  role?: string;
  noWhatsapp?: string;
  alamat?: Alamat | null;
  tokenVersion?: number | null;
  emailVerified?: boolean | null;
  twoFactorEnabled?: boolean | null;
};

export function hashPassword(kataSandi: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(kataSandi, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(kataSandi: string, tersimpan: string): boolean {
  const [algo, salt, hash] = tersimpan.split("$");
  if (algo !== "scrypt" || !salt || !hash) return false;
  try {
    const kandidat = scryptSync(kataSandi, salt, 64);
    const ekspektasi = Buffer.from(hash, "hex");
    return (
      kandidat.length === ekspektasi.length &&
      timingSafeEqual(kandidat, ekspektasi)
    );
  } catch {
    return false;
  }
}

function signToken(userId: string, exp: number, tv: number): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp, tv })
  ).toString("base64url");
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

/**
 * Verifikasi tanda tangan + masa berlaku token.
 * Mengembalikan uid dan versi token; pencocokan `tv` dengan dokumen user
 * dilakukan di getSessionUser (butuh baca database).
 */
export function verifyToken(token: string): { uid: string; tv: number } | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const ekspektasi = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  const sigAktual = Buffer.from(sig);
  const sigHarapan = Buffer.from(ekspektasi);
  if (
    sigAktual.length !== sigHarapan.length ||
    !timingSafeEqual(sigAktual, sigHarapan)
  ) {
    return null;
  }
  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { uid?: unknown; exp?: unknown; tv?: unknown };
    if (typeof data.uid !== "string" || typeof data.exp !== "number") {
      return null;
    }
    if (Date.now() > data.exp) return null;
    // Token lama (sebelum ada tokenVersion) diperlakukan sebagai versi 0.
    const tv = typeof data.tv === "number" ? data.tv : 0;
    return { uid: data.uid, tv };
  } catch {
    return null;
  }
}

export function buatToken(userId: string, tokenVersion = 0): string {
  return signToken(userId, Date.now() + SESSION_DETIK * 1000, tokenVersion);
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_DETIK,
};

export const cookieName = COOKIE_NAME;

/**
 * Sesi dibaca segar dari database dan dicocokkan dengan `tokenVersion`
 * dokumen user. Menaikkan tokenVersion (logout, ganti sandi, tindakan admin)
 * membuat SEMUA token lama otomatis tidak berlaku, tanpa perlu menyimpan
 * daftar sesi.
 */
export async function getSessionUser(): Promise<UserSesi | null> {
  if (!authConfigured) return null;
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const isi = verifyToken(token);
  if (!isi) return null;
  try {
    // Otorisasi wajib membaca data segar, bukan dari CDN yang bisa basi.
    const user = await sanityServerClient.getDocument<UserSesi>(isi.uid);
    if (!user) return null;
    const versiUser = user.tokenVersion ?? 0;
    if (versiUser !== isi.tv) return null;
    // Salin kolom yang aman saja. Dokumen aslinya memuat passwordHash dan
    // totpSecret, yang akan ikut terkirim bila objek ini sampai ke klien.
    return {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      noWhatsapp: user.noWhatsapp,
      alamat: user.alamat ?? null,
      tokenVersion: versiUser,
      emailVerified: user.emailVerified ?? false,
      twoFactorEnabled: user.twoFactorEnabled ?? false,
    };
  } catch {
    return null;
  }
}

/** Naikkan tokenVersion → semua sesi user ini langsung tidak berlaku. */
export async function cabutSemuaSesi(userId: string): Promise<number> {
  const hasil = (await sanityServerClient
    .patch(userId)
    .setIfMissing({ tokenVersion: 0 })
    .inc({ tokenVersion: 1 })
    .commit()) as { tokenVersion?: number };
  return hasil.tokenVersion ?? 1;
}
