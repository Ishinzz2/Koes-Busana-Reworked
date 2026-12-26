import Image from "next/image";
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
    <div className="muncul-gulir mb-6 flex items-end justify-between gap-6 md:mb-8">
      <div className="max-w-lg">
        <p className="eyebrow hidden md:block">{eyebrow}</p>
        <Penggaris className="my-3 hidden md:block" />
        <h2 className="judul-2">{judul}</h2>
        {children && <p className="mt-2 hidden text-muted md:block">{children}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="group -mr-3 flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 text-sm font-semibold hover:underline sm:mr-0"
        >
          {/* Di ponsel cukup panahnya, supaya judul tidak terhimpit. */}
          <span className="sr-only sm:not-sr-only">Lihat semua</span>
          <ArrowRight aria-hidden className="size-5 transition-transform duration-200 group-hover:translate-x-1 sm:size-4" />
        </Link>
      )}
    </div>
  );
}

const warna = ["bg-beige-1", "bg-beige-2", "bg-beige-3", "bg-beige-4"];

export function KartuKategori({
  kategori,
  foto = {},
}: {
  kategori: Kategori[];
  /** Foto busana per slug kategori. */
  foto?: Record<string, string | undefined>;
}) {
  return (
    <ul className="grid grid-cols-2 gap-2.5 md:gap-6 lg:grid-cols-4">
      {kategori.slice(0, 4).map((k, i) => (
        <li key={k.slug} className="muncul-gulir">
          <Link
            href={`/katalog?kategori=${k.slug}`}
            className={cn(
              "group flex h-full min-h-36 flex-col overflow-hidden rounded-kartu md:min-h-50",
              warna[i]
            )}
          >
            {foto[k.slug] && (
              <span aria-hidden className="relative block aspect-5/4 shrink-0 overflow-hidden">
                <Image
                  src={foto[k.slug]!}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 300px, 50vw"
                  className="object-cover object-[center_45%] transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              </span>
            )}
            <span className="flex grow flex-col p-4 md:p-6">
              <span className={cn("judul-3", !foto[k.slug] && "mt-auto")}>{k.title}</span>
              <span className="mt-1 text-sm leading-5">{k.description}</span>
              <span className="mt-auto hidden items-center gap-2 pt-4 text-sm font-semibold group-hover:underline md:flex">
                {k.slug === "seragam" ? "Kirim desain atau pilih model" : "Lihat koleksi"}
                <ArrowRight
                  aria-hidden
                  className="size-4 transition-transform duration-200 group-hover:translate-x-1"
                />
              </span>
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
        <li key={judul} className="muncul-gulir border-t border-current/25 pt-4">
          <span aria-hidden className="font-serif text-3xl leading-none font-light opacity-70">
            {i + 1}
          </span>
          <h3 className="judul-3 mt-4">{judul}</h3>
          <p className="mt-2 max-w-sm opacity-85">{teks}</p>
        </li>
      ))}
    </ol>
  );
}

export function AjakanAkhir({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section className="muncul-gulir flex flex-col justify-between gap-6 rounded-panel bg-beige-2 p-6 md:p-10 lg:flex-row lg:items-center">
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
