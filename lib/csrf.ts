import { NextResponse } from "next/server";

// Proteksi CSRF untuk operasi yang mengubah data.
//
// SameSite=Lax pada cookie sesi sudah menahan sebagian besar serangan, tetapi
// bukan kontrol penuh. Setiap permintaan mutasi (POST/PATCH/DELETE) harus
// berasal dari origin yang sama dengan host aplikasi.
//
// Browser selalu mengirim header Origin untuk permintaan POST/PATCH/DELETE,
// jadi permintaan sah dari UI tidak terpengaruh. Klien non-browser (curl,
// skrip) wajib menyertakan header Origin atau Referer yang cocok.

function hostDari(nilai: string | null): string | null {
  if (!nilai) return null;
  try {
    return new URL(nilai).host.toLowerCase();
  } catch {
    return null;
  }
}

export function asalPermintaanSah(request: Request): boolean {
  const asal = hostDari(request.headers.get("origin"));
  const referer = hostDari(request.headers.get("referer"));
  const target = hostDari(
    request.headers.get("host")
      ? `http://${request.headers.get("host")}`
      : null
  );
  const situsResmi = hostDari(process.env.NEXT_PUBLIC_SITE_URL ?? null);

  // Browser modern menyebut sendiri bila permintaan datang dari situs lain.
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;

  const cocok = (h: string | null) =>
    h !== null && (h === target || h === situsResmi);

  // Referer hanya dipakai bila Origin memang tidak dikirim. Origin yang tidak cocok
  // (termasuk "null" dari iframe terisolasi) selalu ditolak.
  return request.headers.has("origin") ? cocok(asal) : cocok(referer);
}

export function tolakAsal(): NextResponse {
  return NextResponse.json(
    { error: "Permintaan ditolak: origin permintaan tidak dikenal" },
    { status: 403 }
  );
}

/**
 * Dipakai di awal handler mutasi. Mengembalikan NextResponse 403 bila asal
 * tidak sah, atau null bila permintaan boleh lanjut.
 */
export function periksaAsal(request: Request): NextResponse | null {
  return asalPermintaanSah(request) ? null : tolakAsal();
}
