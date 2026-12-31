import { NextResponse, after } from "next/server";
import { cookies } from "next/headers";
import { sanityServerClient, writeConfigured } from "@/sanity/lib/server";
import {
  authConfigured,
  buatToken,
  cookieName,
  cookieOptions,
} from "@/lib/auth";
import { kunciRateLimit } from "@/lib/rate-limit";
import { cekRateLimitTahan } from "@/lib/rate-limit-tahan";
import { galatSandi, hashPassword } from "@/lib/sandi";
import { periksaAsal } from "@/lib/csrf";
import { email as validasiEmail, nomorWa, teks } from "@/lib/validation";
import { idUser } from "@/lib/kunci";
import { logger } from "@/lib/logger";
import { kirimVerifikasiEmail } from "@/lib/verifikasi-email";

export async function POST(request: Request) {
  if (!authConfigured) {
    return NextResponse.json(
      { error: "Autentikasi belum dikonfigurasi. Atur AUTH_SECRET di .env.local." },
      { status: 503 }
    );
  }
  if (!writeConfigured) {
    return NextResponse.json(
      { error: "Token tulis Sanity belum diatur. Isi SANITY_API_WRITE_TOKEN di .env.local." },
      { status: 503 }
    );
  }

  const csrf = periksaAsal(request);
  if (csrf) return csrf;

  // Anti pembuatan akun massal: 5 registrasi / 30 menit per IP.
  const rl = await cekRateLimitTahan(kunciRateLimit(request, "register"), 5, 30 * 60_000);
  if (!rl.boleh) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan pendaftaran. Coba lagi nanti." },
      { status: 429, headers: { "Retry-After": String(rl.resetDetik) } }
    );
  }

  const body = await request.json().catch(() => null);
  const b =
    typeof body === "object" && body !== null
      ? (body as Record<string, unknown>)
      : {};

  const nama = teks(b.name, { min: 2, maks: 80, label: "Nama" });
  if (!nama.ok) return NextResponse.json({ error: nama.error }, { status: 400 });
  const email = validasiEmail(b.email);
  if (!email.ok) return NextResponse.json({ error: email.error }, { status: 400 });
  const wa = nomorWa(b.noWhatsapp);
  if (!wa.ok) return NextResponse.json({ error: wa.error }, { status: 400 });
  const password = typeof b.password === "string" ? b.password : "";
  const lemah = galatSandi(password, email.data);
  if (lemah) return NextResponse.json({ error: lemah }, { status: 400 });

  try {
    // _id berasal dari email, jadi dua pendaftaran bersamaan dengan email yang
    // sama tidak bisa menghasilkan dua akun.
    const id = idUser(email.data);
    const emailTerpakai = await sanityServerClient.fetch<string | null>(
      `*[_type == "user" && (_id == $id || email == $email)][0]._id`,
      { id, email: email.data }
    );
    if (emailTerpakai) {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Silakan masuk." },
        { status: 409 }
      );
    }

    const dokumen = await sanityServerClient.create({
      _id: id,
      _type: "user",
      name: nama.data,
      email: email.data,
      noWhatsapp: wa.data,
      passwordHash: await hashPassword(password),
      role: "customer",
    });

    const store = await cookies();
    store.set(cookieName, buatToken(dokumen._id), cookieOptions);

    logger.info("Registrasi akun", { userId: dokumen._id });

    after(() => kirimVerifikasiEmail(dokumen._id, email.data));

    return NextResponse.json(
      {
        user: {
          _id: dokumen._id,
          name: dokumen.name,
          email: dokumen.email,
          role: "customer",
          noWhatsapp: dokumen.noWhatsapp,
        },
      },
      { status: 201 }
    );
  } catch (galat) {
    logger.error("Gagal mendaftarkan akun", {
      pesan: galat instanceof Error ? galat.message : String(galat),
    });
    return NextResponse.json(
      { error: "Akun belum bisa dibuat karena ada gangguan. Coba lagi sebentar lagi." },
      { status: 500 }
    );
  }
}