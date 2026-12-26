import { NextResponse, type NextRequest } from "next/server";

// Security header global. Konvensi file `proxy` menggantikan `middleware`
// yang di-deprecate di Next.js 16.
//
// CSP memakai 'unsafe-inline'/'unsafe-eval' karena Next.js menyuntikkan skrip
// inline untuk hidrasi dan memakai eval di sebagian sumber. Ini tetap menutup
// frame-ancestors, object-src, dan base-uri.

function buildCsp(studio: boolean) {
  const development = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    // Halaman statis tidak bisa menerima nonce per permintaan, jadi skrip inline
    // hidrasi Next.js tetap diizinkan; unsafe-eval hanya di dev.
    `script-src 'self' 'unsafe-inline'${development ? " 'unsafe-eval'" : ""}${studio ? " https://core.sanity-cdn.com" : ""}`,
    // Komponen menggunakan style attribute dinamis; nonaktifkan unsafe-inline
    // setelah style inline tersebut dipindah ke class.
    "style-src 'self' 'unsafe-inline'",
    "media-src 'self' https://cdn.sanity.io",
    // Studio menampilkan foto profil akun Google atau GitHub yang sedang masuk.
    `img-src 'self' data: blob: https://cdn.sanity.io https://img2.sanity.io${studio ? " https://lh3.googleusercontent.com https://avatars.githubusercontent.com" : ""}`,
    `font-src 'self' data:${studio ? " https://design-system-static.sanity.io" : ""}`,
    // Studio mengecek versi terbarunya ke sanity-cdn.com.
    `connect-src 'self' https://*.sanity.io https://*.apicdn.sanity.io wss:${studio ? " https://sanity-cdn.com" : ""}`,
    // Peta tersemat di halaman lokasi memakai Google Maps; domain keduanya
    // perlu diizinkan karena URL lama dialihkan ke /maps/embed.
    "frame-src 'self' https://www.google.com https://maps.google.com",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(process.env.NODE_ENV === "production" ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

const noIndexPrefix = [
  "/admin",
  "/api",
  "/studio",
  "/masuk",
  "/daftar",
  "/pesanan-saya",
  "/invoice",
  "/simulasi-bayar",
  "/akun",
  "/profil-ukuran",
  "/wishlist",
  "/lupa-sandi",
  "/reset-sandi",
  "/verifikasi-email",
];

export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const { pathname } = request.nextUrl;

  response.headers.set("Content-Security-Policy", buildCsp(pathname === "/studio" || pathname.startsWith("/studio/")));
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()"
  );
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains; preload"
  );

  // Area privat & area kerja tidak perlu diindeks mesin pencari.
  if (noIndexPrefix.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
