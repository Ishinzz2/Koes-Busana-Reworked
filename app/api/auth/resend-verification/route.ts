import { NextResponse } from "next/server";
import { defineQuery } from "next-sanity";
import { sanityServerClient, writeConfigured } from "@/sanity/lib/server";
import { getSessionUser } from "@/lib/auth";
import { kirimVerifikasiEmail } from "@/lib/verifikasi-email";
import { cekRateLimit, kunciRateLimit } from "@/lib/rate-limit";
import { periksaAsal } from "@/lib/csrf";
import { logger } from "@/lib/logger";

const statusEmailQuery = defineQuery(`
  *[_type == "user" && _id == $id][0]{ _id, email, emailVerified }
`);

/** Kirim ulang tautan verifikasi untuk pengguna yang sedang masuk. */
export async function POST(request: Request) {
  const csrf = periksaAsal(request);
  if (csrf) return csrf;

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Masuk dulu untuk meminta verifikasi" }, { status: 401 });
  }

  const rl = await cekRateLimit(kunciRateLimit(request, "kirim-ulang-verifikasi", user._id), 3, 60 * 60_000);
  if (!rl.boleh) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi nanti." },
      { status: 429, headers: { "Retry-After": String(rl.resetDetik) } }
    );
  }

  if (!writeConfigured) {
    return NextResponse.json(
      { error: "Token tulis Sanity belum diatur." },
      { status: 503 }
    );
  }

  try {
    const data = await sanityServerClient.fetch<{
      _id: string;
      email?: string;
      emailVerified?: boolean | null;
    } | null>(statusEmailQuery, { id: user._id });

    if (!data) {
      return NextResponse.json({ error: "Akun tidak ditemukan" }, { status: 404 });
    }
    if (data.emailVerified) {
      return NextResponse.json({ ok: true, sudahTerverifikasi: true });
    }

    const terkirim = await kirimVerifikasiEmail(data._id, data.email ?? user.email);
    return NextResponse.json({ ok: true, terkirim });
  } catch (galat) {
    logger.error("Gagal mengirim ulang verifikasi", {
      pesan: galat instanceof Error ? galat.message : String(galat),
    });
    return NextResponse.json(
      { error: "Gagal mengirim tautan verifikasi" },
      { status: 500 }
    );
  }
}
