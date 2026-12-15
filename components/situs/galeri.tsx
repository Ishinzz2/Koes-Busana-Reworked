"use client";

import { useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Produk } from "@/lib/katalog";
import { VideoProduk } from "./video-produk";

export function Galeri({ foto, nama, video }: Pick<Produk, "foto" | "video"> & { nama: string }) {
  // Video menempati posisi kedua, seperti di desain.
  const media: (string | "video")[] = video ? [...foto.slice(0, 1), "video", ...foto.slice(1)] : foto;
  const [pilih, setPilih] = useState(0);
  const aktif = media[pilih];

  return (
    <div>
      <div className="relative aspect-4/5 overflow-hidden rounded-kartu bg-beige-3 md:aspect-[17/18]">
        {aktif === "video" && video ? (
          <VideoProduk
            video={video}
            poster={foto[0]}
            nama={nama}
            className="size-full bg-ink object-contain"
          />
        ) : (
          aktif && (
            <Image
              src={aktif}
              alt={media.length > 1 ? `${nama}, foto ${pilih + 1}` : nama}
              fill
              preload
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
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
                  "relative block aspect-5/4 w-full overflow-hidden rounded-kartu border-2 bg-beige-3",
                  pilih === i ? "border-olive-deep" : "border-transparent"
                )}
              >
                <Image
                  src={m === "video" ? (foto[0] ?? "/img/hero-home.webp") : m}
                  alt=""
                  fill
                  sizes="160px"
                  className="object-cover"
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
    </div>
  );
}
