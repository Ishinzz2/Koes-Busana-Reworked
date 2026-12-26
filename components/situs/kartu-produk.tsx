import Image from "next/image";
import Link from "next/link";
import { Play } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import type { Produk } from "@/lib/katalog";
import { TombolWishlist } from "./tombol-wishlist";

const durasi = (detik?: number | null) =>
  detik ? ` · ${Math.floor(detik / 60)}:${String(Math.round(detik % 60)).padStart(2, "0")}` : "";

export function KartuProduk({ produk, utama = false }: { produk: Produk; utama?: boolean }) {
  const { slug, name, price, kategori, sizes, foto, video } = produk;
  return (
    <article className="group relative">
      <div className="relative aspect-4/5 overflow-hidden rounded-kartu bg-beige-3">
        {foto[0] && (
          <Image
            src={foto[0]}
            alt={name}
            fill
            loading={utama ? "eager" : "lazy"}
            sizes="(min-width: 1024px) 302px, (min-width: 768px) 33vw, 50vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        )}
        {foto[1] && (
          <Image
            src={foto[1]}
            alt=""
            aria-hidden
            fill
            loading="lazy"
            sizes="(min-width: 1024px) 302px, (min-width: 768px) 33vw, 50vw"
            className="object-cover opacity-0 transition-all duration-500 ease-out group-hover:scale-105 group-hover:opacity-100"
          />
        )}
        {video && (
          <span className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-badge bg-ink/75 px-2 py-1 text-xs leading-4 text-paper">
            <Play aria-hidden className="size-3 fill-current" />
            Video{durasi(video.durasiDetik)}
          </span>
        )}
      </div>
      <div className="mt-3 flex flex-col justify-between gap-x-3 lg:flex-row lg:items-baseline">
        <h3 className="judul-4">
          {/* Tautan melebar ke seluruh kartu; tombol hati berada di atasnya. */}
          <Link href={`/katalog/${slug}`} className="after:absolute after:inset-0">
            {name}
          </Link>
        </h3>
        <p className="text-sm font-semibold whitespace-nowrap">
          {price ? formatRupiah(price) : "Harga konsultasi"}
        </p>
      </div>
      <p className="mt-0.5 text-sm text-muted">
        {[kategori?.title, sizes.join(", ")].filter(Boolean).join(" · ")}
      </p>
      <div className="absolute top-2 right-2 z-10">
        <TombolWishlist slug={slug} nama={name} />
      </div>
    </article>
  );
}

export function KisiProduk({ produk, utama = 0 }: { produk: Produk[]; utama?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-x-2.5 gap-y-6 md:grid-cols-3 md:gap-x-6 md:gap-y-10 lg:grid-cols-4">
      {produk.map((p, i) => (
        // Produk di layar pertama langsung tampil supaya halaman terasa cepat.
        <li key={p._id} className={i < utama ? undefined : "muncul-gulir"}>
          <KartuProduk produk={p} utama={i < utama} />
        </li>
      ))}
    </ul>
  );
}
