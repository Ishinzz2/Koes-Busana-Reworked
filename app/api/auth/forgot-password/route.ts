import { NextResponse, after } from "next/server";
import { sanityServerClient, writeConfigured } from "@/sanity/lib/server";
import { kunciRateLimit } from "@/lib/rate-limit";
import { cekRateLimitTahan } from "@/lib/rate-limit-tahan";
import { periksaAsal } from "@/lib/csrf";
import { email as validasiEmail } from "@/lib/validation";
import { terbitkanToken } from "@/lib/auth-tokens";
import { kirimEmail, tautanAbsolut } from "@/lib/mailer";
import { logger } from "@/lib/logger";

/**
 * Permintaan reset kata sandi.
 *
 * Respons SELALU sama (200 + pesan generik) baik email terdaftar maupun tidak.
 * Ini mencegah endpoint dipakai untuk menebak email mana yang punya akun.
 * Token mentah hanya dikirim lewat email; database menyimpan hash-nya.
 */
export async function POST(request: Request) {
  const csrf = periksaAsal(request);
  if (csrf) return csrf;

  const rl = await cekRateLimitTahan(kunciRateLimit(request, "lupa-sandi"), 5, 30 * 60_000);
  if (!rl.boleh) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi nanti." },
      { status: 429, headers: { "Retry-After": String(rl.resetDetik) } }
    );
  }

  const body = await request.json().catch(() => null);
  const b = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const email = validasiEmail(b.email);
  if (!email.ok) {
    return NextResponse.json({ error: email.error }, { status: 400 });
  }

  const jawaban = {
    ok: true,
    pesan: "Bila email terdaftar, tautan reset sudah dikirim.",
  };

  if (!writeConfigured) return NextResponse.json(jawaban);

  // Dikerjakan setelah respons, supaya lama respons tidak membocorkan email mana yang terdaftar.
  after(() => kirimTautanReset(email.data));
  return NextResponse.json(jawaban);
}

async function kirimTautanReset(email: string) {
  try {
    // Satu alamat paling banyak menerima tiga email per jam, dari IP mana pun.
    if (!(await cekRateLimitTahan(`lupa-sandi:akun:${email}`, 3, 60 * 60_000)).boleh) return;
    const user = await sanityServerClient.fetch<{ _id: string } | null>(
      `*[_type == "user" && email == $email][0]{_id}`,
      { email }
    );
    if (!user) {
      logger.info("Permintaan reset untuk email tidak terdaftar");
      return;
    }
    const token = await terbitkanToken(user._id, "reset_sandi");
    await kirimEmail({
      ke: email,
      subjek: "Atur ulang kata sandi Koes Busana",
      teks: [
        "Kami menerima permintaan untuk mengatur ulang kata sandi akun Koes Busana.",
        "",
        `Buat kata sandi baru: ${tautanAbsolut("/reset-sandi")}?token=${encodeURIComponent(token)}`,
        "",
        "Tautan berlaku 60 menit dan hanya bisa dipakai satu kali.",
        "Bila Anda tidak meminta reset, abaikan email ini; kata sandi tidak berubah.",
      ].join("\n"),
      peristiwa: "reset_sandi",
    });
  } catch (galat) {
    logger.error("Gagal memproses permintaan reset", {
      pesan: galat instanceof Error ? galat.message : String(galat),
    });
  }
}
