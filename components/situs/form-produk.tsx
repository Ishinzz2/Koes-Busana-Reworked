"use client";

import { useState } from "react";
import { PengaturJumlah } from "@/components/ui/pengatur-jumlah";
import { PilihUkuran } from "@/components/ui/pilih-ukuran";
import { TombolTautan } from "@/components/ui/tombol";
import { TabelUkuran } from "@/components/pesanan/tabel-ukuran";
import type { BarisTabelUkuran } from "@/lib/ukuran";
import { TombolWishlist } from "./tombol-wishlist";

export function FormProduk({
  slug,
  nama,
  ukuran,
  tabel,
}: {
  slug: string;
  nama: string;
  ukuran: string[];
  tabel: BarisTabelUkuran[];
}) {
  const [pilih, setPilih] = useState(ukuran[0] ?? null);
  const [jumlah, setJumlah] = useState(1);
  const q = new URLSearchParams({ produk: slug, jumlah: String(jumlah) });
  if (pilih) q.set("ukuran", pilih);

  return (
    <div className="mt-5 grid gap-5">
      {ukuran.length > 0 && (
        <div>
          <PilihUkuran pilihan={ukuran} nilai={pilih} onUbah={setPilih} />
          <div className="mt-3">
            <TabelUkuran tabel={tabel} terpilih={pilih} />
          </div>
          <p className="mt-2 text-sm text-muted">
            Tidak ada yang pas? Saat memesan kamu bisa mengisi ukuran badan sendiri atau diukur di tempat jahit.
          </p>
        </div>
      )}
      <div>
        <p className="mb-2 text-sm font-semibold">Jumlah</p>
        <div className="flex items-center gap-3">
          <PengaturJumlah nilai={jumlah} onUbah={setJumlah} />
          <span className="text-sm text-muted">{jumlah} potong</span>
        </div>
      </div>
      <div className="flex gap-2">
        <TombolTautan href={`/pesanan?${q}`} className="flex-1">
          Pesan sekarang
        </TombolTautan>
        <TombolWishlist slug={slug} nama={nama} bentuk="kotak" />
      </div>
      <p className="text-sm text-muted">
        Ukuran dan jumlah masih bisa diubah, dan model lain bisa ditambahkan di halaman pemesanan.
      </p>
    </div>
  );
}
