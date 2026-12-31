import "server-only";
import { NextResponse, after } from "next/server";
import { getSessionUser, type UserSesi } from "@/lib/auth";
import { periksaAsal } from "@/lib/csrf";
import { laporkanGalat } from "@/lib/lapor-galat";
import { logger } from "@/lib/logger";
import { cekRateLimit, kunciRateLimit } from "@/lib/rate-limit";
import type { Hasil } from "@/lib/validation";

/** Galat yang pesannya aman ditampilkan ke pengguna. */
export class GalatApi extends Error {
  constructor(
    readonly status: number,
    pesan: string,
    readonly rincian: Record<string, unknown> = {}
  ) {
    super(pesan);
  }
}

/** Ambil nilai hasil validasi, atau hentikan dengan 400. */
export function wajib<T>(hasil: Hasil<T>): T {
  if (!hasil.ok) throw new GalatApi(400, hasil.error);
  return hasil.data;
}

/** Baca body JSON berbentuk objek, atau hentikan dengan 400. */
export async function bacaJson(request: Request): Promise<Record<string, unknown>> {
  const isi: unknown = await request.json().catch(() => null);
  if (typeof isi !== "object" || isi === null || Array.isArray(isi)) {
    throw new GalatApi(400, "Data tidak valid");
  }
  return isi as Record<string, unknown>;
}

export function pesanGalat(galat: unknown): string {
  return galat instanceof Error ? galat.message : String(galat);
}

type Opsi = {
  /** Kalimat untuk pengguna saat terjadi galat tak terduga. */
  gagal: string;
  batas?: { aksi: string; jumlah: number; menit: number };
};

type Konteks<P, U> = { request: Request; params: P; user: U };
type Penangan<P, U> = (k: Konteks<P, U>) => Promise<unknown>;
type Rute<P> = (request: Request, ctx: { params: Promise<P> }) => Promise<Response>;

async function jalankan<P>(
  request: Request,
  ctx: { params: Promise<P> },
  opsi: Opsi,
  akses: "publik" | "pengguna" | "admin",
  penangan: Penangan<P, UserSesi | null>
): Promise<Response> {
  try {
    if (request.method !== "GET") {
      const ditolak = periksaAsal(request);
      if (ditolak) return ditolak;
    }

    const user = akses === "publik" ? null : await getSessionUser();
    if (akses !== "publik" && !user) throw new GalatApi(401, "Masuk dulu untuk melanjutkan");
    if (akses === "admin" && user?.role !== "admin") throw new GalatApi(403, "Akses ditolak");

    if (opsi.batas) {
      const { aksi, jumlah, menit } = opsi.batas;
      const rl = await cekRateLimit(
        kunciRateLimit(request, aksi, user?._id),
        jumlah,
        menit * 60_000
      );
      if (!rl.boleh) {
        return NextResponse.json(
          { error: "Terlalu banyak permintaan. Coba lagi nanti." },
          { status: 429, headers: { "Retry-After": String(rl.resetDetik) } }
        );
      }
    }

    const hasil = await penangan({ request, params: await ctx.params, user });
    return hasil instanceof Response ? hasil : NextResponse.json(hasil ?? { ok: true });
  } catch (galat) {
    if (galat instanceof GalatApi) {
      return NextResponse.json(
        { error: galat.message, ...galat.rincian },
        { status: galat.status }
      );
    }
    logger.error(opsi.gagal, { pesan: pesanGalat(galat) });
    after(() => laporkanGalat(opsi.gagal, galat));
    return NextResponse.json({ error: opsi.gagal }, { status: 500 });
  }
}

/**
 * Pembungkus route API: cek asal (CSRF), sesi, peran, batas laju, dan format
 * galat ditangani di satu tempat supaya tidak ada route yang lupa salah satunya.
 */
export function rutePublik<P = object>(opsi: Opsi, penangan: Penangan<P, null>): Rute<P> {
  return (request, ctx) =>
    jalankan(request, ctx, opsi, "publik", penangan as Penangan<P, UserSesi | null>);
}

export function rutePengguna<P = object>(opsi: Opsi, penangan: Penangan<P, UserSesi>): Rute<P> {
  return (request, ctx) =>
    jalankan(request, ctx, opsi, "pengguna", penangan as Penangan<P, UserSesi | null>);
}

export function ruteAdmin<P = object>(opsi: Opsi, penangan: Penangan<P, UserSesi>): Rute<P> {
  return (request, ctx) =>
    jalankan(request, ctx, opsi, "admin", penangan as Penangan<P, UserSesi | null>);
}
