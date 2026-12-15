import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { sanityServerClient } from "@/sanity/lib/server";
import {
  authConfigured,
  buatToken,
  cookieName,
  cookieOptions,
  verifyPassword,
} from "@/lib/auth";
import { cekRateLimit, ambilIp } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";
import { periksaAsal } from "@/lib/csrf";
import { verifikasiTotp } from "@/lib/totp";
import { email as validasiEmail } from "@/lib/validation";

const cariUserQuery = `
  *[_type == "user" && email == $email][0] {
    _id, name, email, role, noWhatsapp, passwordHash,
    tokenVersion, twoFactorEnabled, totpSecret
  }
`;

export async function POST(request: Request) {
  if (!authConfigured) {
    return NextResponse.json(
      { error: "Autentikasi belum dikonfigurasi. Atur AUTH_SECRET di .env.local." },
      { status: 503 }
    );
  }

  // CSRF: permintaan mutasi wajib berasal dari origin aplikasi.
  const csrf = periksaAsal(request);
  if (csrf) return csrf;

  const body = await request.json().catch(() => null);
  const mentahEmail =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const kodeTotp = typeof body?.kodeTotp === "string" ? body.kodeTotp : "";

  // Kunci rate limit: per IP dan per email agar brute force satu akun
  // tetap terbatas walau IP berputar.
  const ip = ambilIp(request);
  const rlIp = await cekRateLimit(`login:ip:${ip}`, 20, 15 * 60_000);
  const rlEmail = mentahEmail
    ? await cekRateLimit(`login:email:${mentahEmail}`, 8, 15 * 60_000)
    : { boleh: true, resetDetik: 0, sisa: 0, backend: "memory" as const };
  if (!rlIp.boleh || !rlEmail.boleh) {
    const reset = Math.max(rlIp.resetDetik, rlEmail.resetDetik);
    logger.warn("Login dibatasi rate limit", { ip });
    return NextResponse.json(
      { error: "Terlalu banyak percobaan masuk. Coba lagi nanti." },
      { status: 429, headers: { "Retry-After": String(reset) } }
    );
  }

  if (!mentahEmail || !password) {
    return NextResponse.json(
      { error: "Email dan kata sandi wajib diisi" },
      { status: 400 }
    );
  }

  const email = validasiEmail(mentahEmail);
  if (!email.ok) {
    return NextResponse.json({ error: email.error }, { status: 400 });
  }

  try {
    // Baca segar (tanpa CDN) agar verifikasi kata sandi dan role akurat.
    const user = await sanityServerClient.fetch<{
      _id: string;
      name: string;
      email: string;
      role?: string;
      noWhatsapp?: string;
      passwordHash?: string;
      tokenVersion?: number | null;
      twoFactorEnabled?: boolean | null;
      totpSecret?: string | null;
    } | null>(cariUserQuery, { email: email.data });

    if (!user || !verifyPassword(password, user.passwordHash ?? "")) {
      return NextResponse.json(
        { error: "Email atau kata sandi salah" },
        { status: 401 }
      );
    }

    // 2FA admin: kata sandi benar belum cukup tanpa kode TOTP yang sah.
    if (user.twoFactorEnabled) {
      if (!user.totpSecret) {
        logger.error("2FA aktif tanpa secret", { userId: user._id });
        return NextResponse.json(
          { error: "Konfigurasi 2FA rusak. Hubungi pemilik toko." },
          { status: 500 }
        );
      }
      if (!kodeTotp) {
        return NextResponse.json(
          { error: "Kode 2FA wajib diisi", butuh2fa: true },
          { status: 401 }
        );
      }
      if (!verifikasiTotp(user.totpSecret, kodeTotp)) {
        logger.warn("Kode 2FA salah", { userId: user._id });
        return NextResponse.json(
          { error: "Kode 2FA tidak valid", butuh2fa: true },
          { status: 401 }
        );
      }
    }

    const store = await cookies();
    // Tanpa "Ingat saya", cookie hilang saat browser ditutup.
    const { maxAge, ...opsiSesi } = cookieOptions;
    store.set(
      cookieName,
      buatToken(user._id, user.tokenVersion ?? 0),
      body?.ingat === true ? { ...opsiSesi, maxAge } : opsiSesi
    );

    logger.info("Login berhasil", { userId: user._id, role: user.role });

    return NextResponse.json({
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        noWhatsapp: user.noWhatsapp,
      },
    });
  } catch (galat) {
    logger.error("Gagal memproses login", {
      pesan: galat instanceof Error ? galat.message : String(galat),
    });
    return NextResponse.json(
      { error: "Gagal memproses login. Periksa konfigurasi Sanity." },
      { status: 500 }
    );
  }
}
