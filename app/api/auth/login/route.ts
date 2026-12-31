import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { sanityServerClient } from "@/sanity/lib/server";
import {
  authConfigured,
  buatToken,
  cookieName,
  cookieOptions,
  umurSesi,
} from "@/lib/auth";
import { ambilIp } from "@/lib/rate-limit";
import { cekRateLimitTahan } from "@/lib/rate-limit-tahan";
import { verifyPassword } from "@/lib/sandi";
import { logger } from "@/lib/logger";
import { periksaAsal } from "@/lib/csrf";
import { langkahTotp } from "@/lib/totp";
import { email as validasiEmail } from "@/lib/validation";

const cariUserQuery = `
  *[_type == "user" && email == $email][0] {
    _id, name, email, role, noWhatsapp, passwordHash,
    _rev, tokenVersion, twoFactorEnabled, totpSecret, totpLangkah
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

  if (!mentahEmail || !password || password.length > 200) {
    return NextResponse.json(
      { error: "Email dan kata sandi wajib diisi" },
      { status: 400 }
    );
  }

  const email = validasiEmail(mentahEmail);
  if (!email.ok) {
    return NextResponse.json({ error: email.error }, { status: 400 });
  }

  // Tiga lapis: per IP, per akun dari satu IP, dan per akun dari semua IP. Lapis terakhir
  // lebih longgar supaya orang lain tidak mudah mengunci akun admin.
  const ip = ambilIp(request);
  for (const [kunci, batas] of [
    [`login:ip:${ip}`, 20],
    [`login:akun-ip:${email.data}:${ip}`, 8],
    [`login:akun:${email.data}`, 40],
  ] as const) {
    const rl = await cekRateLimitTahan(kunci, batas, 15 * 60_000);
    if (rl.boleh) continue;
    logger.warn("Login dibatasi rate limit");
    return NextResponse.json(
      { error: "Terlalu banyak percobaan masuk. Coba lagi nanti." },
      { status: 429, headers: { "Retry-After": String(rl.resetDetik) } }
    );
  }

  try {
    // Baca segar (tanpa CDN) agar verifikasi kata sandi dan role akurat.
    const user = await sanityServerClient.fetch<{
      _id: string;
      _rev: string;
      name: string;
      email: string;
      role?: string;
      noWhatsapp?: string;
      passwordHash?: string;
      tokenVersion?: number | null;
      twoFactorEnabled?: boolean | null;
      totpSecret?: string | null;
      totpLangkah?: number | null;
    } | null>(cariUserQuery, { email: email.data });

    const cocok = await verifyPassword(password, user?.passwordHash);
    if (!user || !cocok) {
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
      const langkah = langkahTotp(user.totpSecret, kodeTotp);
      // Kode yang sudah pernah dipakai ditolak; `ifRevisionId` menahan dua permintaan bersamaan.
      const diterima =
        langkah !== null &&
        langkah > (user.totpLangkah ?? 0) &&
        (await sanityServerClient
          .patch(user._id)
          .ifRevisionId(user._rev)
          .set({ totpLangkah: langkah })
          .commit()
          .then(() => true, () => false));
      if (!diterima) {
        logger.warn("Kode 2FA salah", { userId: user._id });
        return NextResponse.json(
          { error: "Kode 2FA tidak valid atau sudah dipakai. Tunggu kode berikutnya.", butuh2fa: true },
          { status: 401 }
        );
      }
    }

    const store = await cookies();
    // Tanpa "Ingat saya", cookie hilang saat browser ditutup.
    const ingat = body?.ingat === true;
    const umur = umurSesi(user.role, ingat);
    store.set(cookieName, buatToken(user._id, user.tokenVersion ?? 0, umur), {
      ...cookieOptions,
      maxAge: ingat ? umur : undefined,
    });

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
      { error: "Belum bisa masuk karena ada gangguan. Coba lagi sebentar lagi." },
      { status: 500 }
    );
  }
}
