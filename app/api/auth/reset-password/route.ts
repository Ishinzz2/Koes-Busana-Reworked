import { NextResponse } from "next/server";
import { sanityServerClient, writeConfigured } from "@/sanity/lib/server";
import { cabutSemuaSesi, hashPassword } from "@/lib/auth";
import { cariTokenSah, tandaiTokenDipakai } from "@/lib/auth-tokens";
import { cekRateLimit, kunciRateLimit } from "@/lib/rate-limit";
import { periksaAsal } from "@/lib/csrf";
import { teks } from "@/lib/validation";
import { logger } from "@/lib/logger";

/**
 * Pemakaian token reset.
 *
 * Setelah kata sandi diganti, `tokenVersion` dinaikkan sehingga SEMUA sesi
 * lama (termasuk cookie yang mungkin dicuri) langsung tidak berlaku.
 */
export async function POST(request: Request) {
  const csrf = periksaAsal(request);
  if (csrf) return csrf;

  const rl = await cekRateLimit(kunciRateLimit(request, "reset-sandi"), 10, 15 * 60_000);
  if (!rl.boleh) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan. Coba lagi nanti." },
      { status: 429, headers: { "Retry-After": String(rl.resetDetik) } }
    );
  }

  if (!writeConfigured) {
    return NextResponse.json(
      { error: "Token tulis Sanity belum diatur." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const b = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};

  const token = teks(b.token, { min: 16, maks: 200, label: "Token" });
  if (!token.ok) return NextResponse.json({ error: token.error }, { status: 400 });

  const password = typeof b.password === "string" ? b.password : "";
  if (password.length < 8 || password.length > 200) {
    return NextResponse.json(
      { error: "Kata sandi minimal 8 karakter" },
      { status: 400 }
    );
  }

  try {
    const tersimpan = await cariTokenSah(token.data, "reset_sandi");
    if (!tersimpan) {
      return NextResponse.json(
        { error: "Tautan reset tidak sah atau sudah kedaluwarsa" },
        { status: 400 }
      );
    }

    await sanityServerClient
      .patch(tersimpan.userId)
      .set({ passwordHash: hashPassword(password) })
      .commit();

    // Semua sesi lama mati: kata sandi berubah = pemilik akun berganti kunci.
    await cabutSemuaSesi(tersimpan.userId);
    await tandaiTokenDipakai(tersimpan._id);

    logger.info("Kata sandi direset", { userId: tersimpan.userId });
    return NextResponse.json({ ok: true });
  } catch (galat) {
    logger.error("Gagal mereset kata sandi", {
      pesan: galat instanceof Error ? galat.message : String(galat),
    });
    return NextResponse.json(
      { error: "Gagal mereset kata sandi. Coba lagi." },
      { status: 500 }
    );
  }
}
