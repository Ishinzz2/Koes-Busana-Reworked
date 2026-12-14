"use client";

import "./globals.css";

/** Cadangan terakhir bila layout utama ikut gagal. */
export default function GalatGlobal({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="id">
      <body>
        <title>Gangguan · Koes Busana</title>
        <main className="wadah py-24">
          <h1 className="judul-1">Situs sedang terganggu.</h1>
          <p className="mt-3 text-muted">Coba muat ulang sebentar lagi.</p>
          <button
            type="button"
            onClick={retry}
            className="mt-6 min-h-11 rounded-tombol bg-olive-deep px-5 text-sm font-semibold text-paper"
          >
            Muat ulang
          </button>
        </main>
      </body>
    </html>
  );
}
