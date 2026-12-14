import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Penggaris } from "@/components/ui/halaman";
import { TombolTautan } from "@/components/ui/tombol";
import { cn } from "@/lib/cn";
import type { Kategori } from "@/lib/katalog";
import { TombolWa } from "./tautan-wa";

export function KepalaBagian({
  eyebrow,
  judul,
  children,
  href,
}: {
  eyebrow: string;
  judul: string;
  children?: ReactNode;
  href?: string;
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-6 md:mb-8">
      <div className="max-w-lg">
        <p className="eyebrow hidden md:block">{eyebrow}</p>
        <Penggaris className="my-3 hidden md:block" />
        <h2 className="judul-2">{judul}</h2>
        {children && <p className="mt-2 hidden text-muted md:block">{children}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="flex min-h-11 shrink-0 items-center gap-2 text-sm font-semibold hover:underline"
        >
          Lihat semua <ArrowRight aria-hidden className="size-4" />
        </Link>
      )}
    </div>
  );
}

const warna = ["bg-beige-1", "bg-beige-2", "bg-beige-3", "bg-beige-4"];

export function KartuKategori({ kategori }: { kategori: Kategori[] }) {
  return (
    <ul className="grid grid-cols-2 gap-2.5 md:gap-6 lg:grid-cols-4">
      {kategori.slice(0, 4).map((k, i) => (
        <li key={k.slug}>
          <Link
            href={`/katalog?kategori=${k.slug}`}
            className={cn(
              "group flex h-full min-h-36 flex-col rounded-kartu p-4 md:min-h-50 md:p-6",
              warna[i]
            )}
          >
            <span aria-hidden className="text-sm font-semibold">
              0{i + 1}
            </span>
            <span className="judul-3 mt-auto pt-6">{k.title}</span>
            <span className="mt-1 text-sm">{k.description}</span>
            <span className="mt-3 hidden items-center gap-2 text-sm font-semibold group-hover:underline md:flex">
              Lihat koleksi <ArrowRight aria-hidden className="size-4" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Langkah({ isi }: { isi: { judul: string; teks: string }[] }) {
  return (
    <ol className="grid gap-8 md:grid-cols-3 md:gap-6">
      {isi.map(({ judul, teks }, i) => (
        <li key={judul} className="border-t border-current/25 pt-4">
          <span aria-hidden className="text-sm font-semibold">
            0{i + 1}
          </span>
          <h3 className="judul-4 mt-2">{judul}</h3>
          <p className="mt-1 text-sm opacity-85">{teks}</p>
        </li>
      ))}
    </ol>
  );
}

export function AjakanAkhir({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section className="flex flex-col justify-between gap-6 rounded-panel bg-beige-2 p-6 md:p-10 lg:flex-row lg:items-center">
      <div className="max-w-xl">
        <h2 className="judul-3">{judul}</h2>
        <p className="mt-2">{children}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <TombolTautan href="/pesanan">Mulai pemesanan</TombolTautan>
        <TombolTautan href="/katalog" varian="garis">
          Lihat katalog
        </TombolTautan>
        <TombolWa pesan="Halo Koes Busana, saya ingin bertanya tentang jahit custom." varian="polos" />
      </div>
    </section>
  );
}
