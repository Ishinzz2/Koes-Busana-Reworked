"use client";

import { useState } from "react";
import Image from "next/image";
import { Expand, Play } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/cn";
import type { Produk } from "@/lib/katalog";
import { VideoProduk } from "./video-produk";

export function Galeri({ foto, nama, video }: Pick<Produk, "foto" | "video"> & { nama: string }) {
  // Video menempati posisi kedua, seperti di desain.
  const media: (string | "video")[] = video ? [...foto.slice(0, 1), "video", ...foto.slice(1)] : foto;
  const [pilih, setPilih] = useState(0);
  const [perbesar, setPerbesar] = useState(false);
  const aktif = media[pilih];

  return (
    <div>
      <div className="group relative aspect-4/5 overflow-hidden rounded-kartu bg-beige-3 md:aspect-[17/18]">
        {aktif === "video" && video ? (
          <VideoProduk
            key={`video-${pilih}`}
            video={video}
            poster={foto[0]}
            nama={nama}
            className="animasi-masuk size-full bg-ink object-contain"
          />
        ) : (
          aktif && (
            <>
              <Image
                key={`foto-${pilih}`}
                src={aktif}
                alt={media.length > 1 ? `${nama}, foto ${pilih + 1}` : nama}
                fill
                preload
                sizes="(min-width: 768px) 50vw, 100vw"
                className="animasi-masuk object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
              />
              <button
                type="button"
                onClick={() => setPerbesar(true)}
                aria-label={`Perbesar foto ${nama}`}
                className="absolute right-3 bottom-3 grid size-10 place-items-center rounded-full bg-paper/90 text-ink opacity-90 shadow-xs transition-all duration-200 hover:scale-105 hover:bg-white md:opacity-0 md:group-hover:opacity-100"
              >
                <Expand aria-hidden className="size-4" />
              </button>
            </>
          )
        )}
      </div>
      {media.length > 1 && (
        <ul className="mt-3 grid grid-cols-4 gap-3">
          {media.map((m, i) => (
            <li key={m}>
              <button
                type="button"
                onClick={() => setPilih(i)}
                aria-label={m === "video" ? "Putar video" : `Lihat foto ${i + 1}`}
                aria-current={pilih === i}
                className={cn(
                  "relative block aspect-5/4 w-full overflow-hidden rounded-kartu border-2 bg-beige-3 transition-all duration-200",
                  pilih === i ? "border-olive-deep" : "border-transparent opacity-80 hover:opacity-100"
                )}
              >
                <Image
                  src={m === "video" ? (foto[0] ?? "/img/hero-home.webp") : m}
                  alt=""
                  fill
                  sizes="160px"
                  className="object-cover transition-transform duration-300 hover:scale-105"
                />
                {m === "video" && (
                  <span className="absolute inset-0 grid place-items-center bg-ink/40">
                    <Play aria-hidden className="size-8 rounded-full bg-paper fill-current p-2" />
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      {aktif && aktif !== "video" && (
        <Dialog buka={perbesar} onTutup={() => setPerbesar(false)} judul={nama}>
          <div className="relative aspect-4/5 w-full overflow-hidden rounded-kartu bg-beige-3">
            <Image src={aktif} alt={nama} fill sizes="(min-width: 768px) 480px, 90vw" className="object-cover" />
          </div>
        </Dialog>
      )}
    </div>
  );
}
