import { NextResponse } from "next/server";
import { sanityServerClient, writeConfigured } from "@/sanity/lib/server";
import { cariTokenSah, tandaiTokenDipakai } from "@/lib/auth-tokens";
import { cekRateLimit, kunciRateLimit } from "@/lib/rate-limit";
import { periksaAsal } from "@/lib/csrf";
import { teks } from "@/lib/validation";
import { logger } from "@/lib/logger";

/** Verifikasi email memakai token sekali pakai (hash SHA-256 di database). */
export async function POST(request: Request) {
  const csrf = periksaAsal(request);
  if (csrf) return csrf;

  const rl = await cekRateLimit(kunciRateLimit(request, "verifikasi-email"), 20, 15 * 60_000);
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

  try {
    const tersimpan = await cariTokenSah(token.data, "verifikasi_email");
    if (!tersimpan) {
      return NextResponse.json(
        { error: "Tautan verifikasi tidak sah atau sudah kedaluwarsa" },
        { status: 400 }
      );
    }

    await sanityServerClient
      .patch(tersimpan.userId)
      .set({
        emailVerified: true,
        emailVerifiedAt: new Date().toISOString(),
      })
      .commit();

    await tandaiTokenDipakai(tersimpan._id);
    logger.info("Email diverifikasi", { userId: tersimpan.userId });
    return NextResponse.json({ ok: true });
  } catch (galat) {
    logger.error("Gagal memverifikasi email", {
      pesan: galat instanceof Error ? galat.message : String(galat),
    });
    return NextResponse.json(
      { error: "Gagal memverifikasi email. Coba lagi." },
      { status: 500 }
    );
  }
}
