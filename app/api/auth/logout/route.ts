import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { cabutSemuaSesi, cookieName, cookieOptions, getSessionUser } from "@/lib/auth";
import { periksaAsal } from "@/lib/csrf";
import { logger } from "@/lib/logger";

/**
 * Logout = hapus cookie + naikkan tokenVersion user.
 *
 * Tanpa tokenVersion, cookie yang sudah dicuri tetap sah sampai 7 hari
 * walau pengguna logout. Dengan tokenVersion, semua token lama langsung
 * ditolak oleh getSessionUser().
 */
export async function POST(request: Request) {
  const csrf = periksaAsal(request);
  if (csrf) return csrf;

  const user = await getSessionUser();
  if (user) {
    try {
      await cabutSemuaSesi(user._id);
    } catch (galat) {
      logger.error("Gagal mencabut sesi", {
        userId: user._id,
        pesan: galat instanceof Error ? galat.message : String(galat),
      });
    }
  }

  const store = await cookies();
  store.delete(cookieName);
  store.set(cookieName, "", { ...cookieOptions, maxAge: 0 });
  return NextResponse.json({ ok: true });
}
