"use client";

import { useEffect } from "react";
import { Tombol, TombolTautan } from "@/components/ui/tombol";

export default function Galat({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  const kode = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <div className="wadah py-12 md:py-24">
      <p className="eyebrow">Gagal memuat</p>
      <h1 className="judul-1 mt-3 max-w-xl">Halaman ini belum bisa dibuka.</h1>
      <p className="mt-3 max-w-xl text-muted">
        Ada gangguan saat mengambil data. Pesanan dan akunmu tidak berubah. Coba muat ulang sebentar lagi.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Tombol onClick={retry}>Coba lagi</Tombol>
        <TombolTautan href="/" varian="garis">
          Kembali ke beranda
        </TombolTautan>
      </div>
      {kode && <p className="mt-6 text-sm text-muted">Kode galat: {kode}</p>}
    </div>
  );
}
