"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/cn";
import type { LatarBeranda } from "@/lib/beranda";

/**
 * Latar hero: gambar tampil seketika, video menyusul di atasnya setelah siap.
 * Pengunjung yang mengurangi animasi atau menghemat data melihat gambar dan tombol
 * putar; videonya baru diunduh bila tombol itu ditekan.
 */
export function LatarHero({ gambar, fokus, video, videoPonsel }: LatarBeranda) {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [tampil, setTampil] = useState(false);
  const [otomatis, setOtomatis] = useState(false);
  const [jeda, setJeda] = useState(true);

  useEffect(() => {
    const hemat = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const ponsel = matchMedia("(max-width: 767px)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOtomatis(!hemat && !matchMedia("(prefers-reduced-motion: reduce)").matches);
    setSrc((ponsel && videoPonsel) || video || null);
  }, [video, videoPonsel]);

  function balik() {
    const v = ref.current;
    if (!v) return;
    // Penolakan browser diabaikan: gambar tetap tampil dan tombolnya bisa ditekan lagi.
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }

  return (
    <>
      <div aria-hidden className="absolute inset-0 overflow-hidden">
        <Image
          src={gambar}
          alt=""
          fill
          preload
          fetchPriority="high"
          // Di ponsel gambar mendatar dipotong setinggi layar, jadi butuh berkas yang lebih lebar.
          sizes="(min-width: 768px) 100vw, 250vw"
          style={{ objectPosition: fokus }}
          className="object-cover"
        />
        {src && (
          <video
            ref={ref}
            src={src}
            autoPlay={otomatis}
            preload={otomatis ? "auto" : "none"}
            loop
            muted
            playsInline
            disablePictureInPicture
            tabIndex={-1}
            onPlaying={() => setTampil(true)}
            onPlay={() => setJeda(false)}
            onPause={() => setJeda(true)}
            onError={() => setSrc(null)}
            className={cn(
              "absolute inset-0 size-full object-cover transition-opacity duration-1000",
              tampil ? "opacity-100" : "opacity-0"
            )}
          />
        )}
        <div className="tirai-hero absolute inset-0" />
      </div>
      {src && (
        <button
          type="button"
          onClick={balik}
          aria-label={jeda ? "Putar video latar" : "Jeda video latar"}
          className="absolute right-3 bottom-3 z-10 grid size-11 place-items-center rounded-full text-paper/90 transition-colors hover:text-paper md:right-6 md:bottom-6"
        >
          <span className="grid size-8 place-items-center rounded-full border border-current bg-ink/60">
            {jeda ? <Play aria-hidden className="size-3.5" /> : <Pause aria-hidden className="size-3.5" />}
          </span>
        </button>
      )}
    </>
  );
}
