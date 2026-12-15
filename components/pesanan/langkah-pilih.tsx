"use client";

import Image from "next/image";
import { useState } from "react";
import { Check, X } from "lucide-react";
import { TombolWa } from "@/components/situs/tautan-wa";
import { PengaturJumlah } from "@/components/ui/pengatur-jumlah";
import { PilihUkuran } from "@/components/ui/pilih-ukuran";
import { Tombol } from "@/components/ui/tombol";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { kunciBaru, type ItemDraf } from "./draf";
import type { BarisPesan, ProdukPesan } from "./pemesanan";
import { RingkasanPesan } from "./ringkasan";

const MAKS_ITEM = 20;

export function LangkahPilih({
  produk,
  baris,
  onUbah,
  onLanjut,
}: {
  produk: ProdukPesan[];
  baris: BarisPesan[];
  onUbah: (items: ItemDraf[]) => void;
  onLanjut: () => void;
}) {
  const [kategori, setKategori] = useState<string | null>(null);
  const items: ItemDraf[] = baris.map(({ kunci, productId, ukuran, jumlah }) => ({
    kunci,
    productId,
    ukuran,
    jumlah,
  }));
  const daftarKategori = [...new Set(produk.map((p) => p.kategori).filter(Boolean))];
  const tampil = kategori ? produk.filter((p) => p.kategori === kategori) : produk;

  const tambah = (p: ProdukPesan) => {
    const terpakai = items.filter((i) => i.productId === p.id).map((i) => i.ukuran);
    const ukuran = p.ukuran.find((u) => !terpakai.includes(u)) ?? null;
    onUbah([...items, { kunci: kunciBaru(), productId: p.id, ukuran, jumlah: 1 }]);
  };
  const ubahItem = (kunci: string, ubahan: Partial<ItemDraf>) =>
    onUbah(items.map((i) => (i.kunci === kunci ? { ...i, ...ubahan } : i)));
  const hapus = (kunci: string) => onUbah(items.filter((i) => i.kunci !== kunci));

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_24rem] lg:gap-10">
      <section aria-labelledby="judul-pilih">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="judul-pilih" className="judul-3">
            Pilih kebutuhan
          </h2>
          <div role="group" aria-label="Saring kategori" className="flex flex-wrap gap-2">
            {[null, ...daftarKategori].map((k) => (
              <button
                key={k ?? "semua"}
                type="button"
                aria-pressed={kategori === k}
                onClick={() => setKategori(k)}
                className="min-h-11 rounded-full border border-line-strong px-4 text-sm aria-pressed:border-olive-deep aria-pressed:bg-olive-deep aria-pressed:font-semibold aria-pressed:text-paper"
              >
                {k ?? "Semua"}
              </button>
            ))}
          </div>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {tampil.map((p) => {
            const terpilih = items.filter((i) => i.productId === p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={terpilih.length > 0}
                  disabled={terpilih.length === 0 && items.length >= MAKS_ITEM}
                  onClick={() =>
                    terpilih.length > 0 ? onUbah(items.filter((i) => i.productId !== p.id)) : tambah(p)
                  }
                  className={cn(
                    "flex w-full items-center gap-4 rounded-kartu border p-3 text-left",
                    terpilih.length > 0
                      ? "border-olive-deep bg-sage"
                      : "border-line-strong bg-panel hover:border-ink"
                  )}
                >
                  <span className="relative h-21 w-17 shrink-0 overflow-hidden rounded-tombol bg-beige-3">
                    {p.foto && <Image src={p.foto} alt="" fill sizes="68px" className="object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{p.nama}</span>
                    <span className="block text-sm text-muted">
                      {[p.kategori, p.ukuran.join(", ")].filter(Boolean).join(" · ")}
                    </span>
                    <span className="mt-1 block text-sm font-semibold">
                      {p.harga ? formatRupiah(p.harga) : "Harga konsultasi"}
                    </span>
                  </span>
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-badge border",
                      terpilih.length > 0
                        ? "border-olive-deep bg-olive-deep text-paper"
                        : "border-line-strong bg-white"
                    )}
                  >
                    {terpilih.length > 0 && <Check className="size-4" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-kartu bg-linen p-4 text-sm">
          <p className="max-w-md">
            Model di luar katalog bisa dipesan lewat WhatsApp: kirim foto referensi, lalu detailnya
            dikonfirmasi sebelum produksi.
          </p>
          <TombolWa pesan="Halo Koes Busana, saya ingin memesan model di luar katalog." />
        </div>
      </section>

      <RingkasanPesan baris={baris} daftar={false}>
        {baris.length > 0 && (
          <ul className="mb-5 divide-y divide-line border-y border-line">
            {baris.map((b) => (
              <li key={b.kunci} className="grid gap-3 py-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="pt-2 font-semibold">{b.produk.nama}</p>
                  <button
                    type="button"
                    aria-label={`Hapus ${b.produk.nama}${b.ukuran ? ` ukuran ${b.ukuran}` : ""}`}
                    onClick={() => hapus(b.kunci)}
                    className="-mr-2 grid size-11 shrink-0 place-items-center rounded-tombol hover:bg-linen"
                  >
                    <X aria-hidden className="size-4" />
                  </button>
                </div>
                {b.produk.ukuran.length > 0 && (
                  <PilihUkuran
                    label="Ukuran"
                    pilihan={b.produk.ukuran}
                    nilai={b.ukuran}
                    onUbah={(ukuran) => ubahItem(b.kunci, { ukuran })}
                  />
                )}
                <div className="flex items-center justify-between gap-3">
                  <PengaturJumlah
                    label={`Jumlah ${b.produk.nama}`}
                    nilai={b.jumlah}
                    onUbah={(jumlah) => ubahItem(b.kunci, { jumlah })}
                  />
                  {b.produk.ukuran.length >
                    baris.filter((x) => x.productId === b.productId).length &&
                    baris.length < MAKS_ITEM && (
                      <button
                        type="button"
                        onClick={() => tambah(b.produk)}
                        className="min-h-11 text-sm font-semibold underline"
                      >
                        + Ukuran lain
                      </button>
                    )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <Tombol className="w-full" onClick={onLanjut}>
          Lanjut ke detail
        </Tombol>
      </RingkasanPesan>
    </div>
  );
}
