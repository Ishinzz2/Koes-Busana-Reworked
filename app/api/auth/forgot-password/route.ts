import { NextResponse } from "next/server";
import { sanityServerClient, writeConfigured } from "@/sanity/lib/server";
import { cekRateLimit, kunciRateLimit } from "@/lib/rate-limit";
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

  const rl = await cekRateLimit(kunciRateLimit(request, "lupa-sandi"), 5, 30 * 60_000);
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

  try {
    const user = await sanityServerClient.fetch<{ _id: string } | null>(
      `*[_type == "user" && email == $email][0]{_id}`,
      { email: email.data }
    );

    if (!user) {
      logger.info("Permintaan reset untuk email tidak terdaftar");
      return NextResponse.json(jawaban);
    }

    const token = await terbitkanToken(user._id, "reset_sandi");
    const tautan = `${tautanAbsolut("/reset-sandi")}?token=${encodeURIComponent(token)}`;

    const hasil = await kirimEmail({
      ke: email.data,
      subjek: "Atur ulang kata sandi Koes Busana",
      teks: [
        "Kami menerima permintaan untuk mengatur ulang kata sandi akun Koes Busana.",
        "",
        `Buka tautan berikut: ${tautan}`,
        "",
        "Tautan berlaku 60 menit dan hanya bisa dipakai satu kali.",
        "Bila Anda tidak meminta reset, abaikan email ini; kata sandi tidak berubah.",
      ].join("\n"),
      peristiwa: "reset_sandi",
    });

    logger.info("Token reset sandi dibuat", { terkirim: hasil.terkirim });
    return NextResponse.json(jawaban);
  } catch (galat) {
    logger.error("Gagal memproses permintaan reset", {
      pesan: galat instanceof Error ? galat.message : String(galat),
    });
    return NextResponse.json(
      { error: "Gagal memproses permintaan reset. Coba lagi." },
      { status: 500 }
    );
  }
}
