"use client";

import { useState } from "react";
import { PengaturJumlah } from "@/components/ui/pengatur-jumlah";
import { PilihUkuran } from "@/components/ui/pilih-ukuran";
import { PilihWarna } from "@/components/ui/pilih-warna";
import { TombolTautan } from "@/components/ui/tombol";
import { TabelUkuran } from "@/components/pesanan/tabel-ukuran";
import { formatRupiah } from "@/lib/format";
import type { BarisTabelUkuran } from "@/lib/ukuran";
import { TombolWa } from "./tautan-wa";
import { TombolBagikan } from "./tombol-bagikan";
import { TombolWishlist } from "./tombol-wishlist";

export function FormProduk({
  slug,
  nama,
  harga,
  warna,
  ukuran,
  tabel,
}: {
  slug: string;
  nama: string;
  /** Null berarti harga konsultasi. */
  harga: number | null;
  warna: string[];
  ukuran: string[];
  tabel: BarisTabelUkuran[];
}) {
  const [pilih, setPilih] = useState(ukuran[0] ?? null);
  const [pilihWarna, setPilihWarna] = useState(warna[0] ?? null);
  const [jumlah, setJumlah] = useState(1);
  const q = new URLSearchParams({ produk: slug, jumlah: String(jumlah) });
  if (pilih) q.set("ukuran", pilih);
  if (pilihWarna) q.set("warna", pilihWarna);

  return (
    <div className="mt-5 grid gap-5">
      {warna.length > 0 && <PilihWarna pilihan={warna} nilai={pilihWarna} onUbah={setPilihWarna} />}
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
          <span className="text-sm text-muted">potong, minimal 1</span>
        </div>
      </div>
      <div className="flex items-baseline justify-between gap-4 border-t border-line pt-4">
        <p className="text-sm text-muted">Subtotal</p>
        <p aria-live="polite" className="font-serif text-xl font-semibold">
          {harga ? formatRupiah(harga * jumlah) : "Harga konsultasi"}
        </p>
      </div>
      <div className="flex gap-2">
        <TombolTautan href={`/pesanan?${q}`} className="flex-1">
          Pesan sekarang
        </TombolTautan>
        <TombolWishlist slug={slug} nama={nama} bentuk="kotak" />
      </div>
      <div className="-my-2 flex flex-wrap gap-2">
        <TombolWa varian="polos" className="flex-1" pesan={`Halo Koes Busana, saya ingin bertanya tentang ${nama}.`}>
          Tanya produk ini
        </TombolWa>
        <TombolBagikan judul={nama} className="flex-1" />
      </div>
      <p className="text-sm text-muted">
        Pilihanmu masih bisa diubah, dan model lain bisa ditambahkan di halaman pemesanan.
      </p>
    </div>
  );
}
