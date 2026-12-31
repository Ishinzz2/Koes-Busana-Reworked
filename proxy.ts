import { NextResponse, type NextRequest } from "next/server";

// Security header global. Konvensi file `proxy` menggantikan `middleware`
// yang di-deprecate di Next.js 16.
//
// Halaman yang memuat data pribadi dirender per permintaan, jadi skripnya memakai nonce:
// skrip sisipan dari luar tidak akan jalan. Halaman publik disajikan statis dan tidak bisa
// menerima nonce, jadi skrip inline hidrasi Next.js di sana tetap diizinkan.
const halamanKetat = [
  "/admin",
  "/akun",
  "/masuk",
  "/daftar",
  "/pesanan-saya",
  "/invoice",
  "/profil-ukuran",
  "/reset-sandi",
  "/verifikasi-email",
];

const cocokAwalan = (pathname: string, daftar: string[]) =>
  daftar.some((p) => pathname === p || pathname.startsWith(`${p}/`));

function buildCsp(studio: boolean, nonce: string | null) {
  const development = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    // unsafe-eval hanya di dev.
    `script-src 'self' ${nonce ? `'nonce-${nonce}' 'strict-dynamic'` : "'unsafe-inline'"}${development ? " 'unsafe-eval'" : ""}${studio ? " https://core.sanity-cdn.com" : ""}`,
    // Komponen menggunakan style attribute dinamis; nonaktifkan unsafe-inline
    // setelah style inline tersebut dipindah ke class.
    "style-src 'self' 'unsafe-inline'",
    "media-src 'self' https://cdn.sanity.io",
    // Studio menampilkan foto profil akun Google atau GitHub yang sedang masuk.
    `img-src 'self' data: blob: https://cdn.sanity.io https://img2.sanity.io${studio ? " https://lh3.googleusercontent.com https://avatars.githubusercontent.com" : ""}`,
    `font-src 'self' data:${studio ? " https://design-system-static.sanity.io" : ""}`,
    // Studio mengecek versi terbarunya ke sanity-cdn.com.
    `connect-src 'self'${studio ? " https://*.sanity.io wss://*.sanity.io https://sanity-cdn.com" : development ? " ws:" : ""}`,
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
  const { pathname } = request.nextUrl;
  const studio = cocokAwalan(pathname, ["/studio"]);
  const nonce = cocokAwalan(pathname, halamanKetat) ? btoa(crypto.randomUUID()) : null;
  const csp = buildCsp(studio, nonce);

  // Next.js membaca nonce dari CSP di header permintaan. Header kiriman pengunjung dibuang.
  const headers = new Headers(request.headers);
  headers.delete("content-security-policy");
  headers.delete("content-security-policy-report-only");
  if (nonce) headers.set("content-security-policy", csp);
  const response = NextResponse.next({ request: { headers } });

  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Cross-Origin-Opener-Policy", studio ? "same-origin-allow-popups" : "same-origin");
  response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  response.headers.set("X-Permitted-Cross-Domain-Policies", "none");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy",
    // Tautan reset dan verifikasi memuat token di alamatnya.
    cocokAwalan(pathname, ["/reset-sandi", "/verifikasi-email"]) ? "same-origin" : "strict-origin-when-cross-origin"
  );
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()"
  );
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains; preload"
  );

  // Area privat & area kerja tidak perlu diindeks mesin pencari.
  if (cocokAwalan(pathname, noIndexPrefix)) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
