import "server-only";
import { urlFor } from "@/sanity/lib/image";
import { sanityPublicClient } from "@/sanity/lib/server";

export type LatarBeranda = {
  gambar: string;
  /** Titik fokus gambar, format `object-position`. */
  fokus: string;
  video: string | null;
  videoPonsel: string | null;
};

type BerandaDb = {
  video: string | null;
  videoPonsel: string | null;
  gambar: { asset?: { _ref: string }; hotspot?: { x: number; y: number } } | null;
};

const persen = (n: number) => `${Math.round(n * 100)}%`;

/** Latar hero dari Studio. Tanpa isian, memakai foto bawaan. */
export async function ambilLatarBeranda(): Promise<LatarBeranda> {
  const b = await sanityPublicClient.fetch<BerandaDb | null>(
    `*[_type == "beranda"][0]{ "video": video.asset->url, "videoPonsel": videoPonsel.asset->url, gambar }`,
    {},
    { next: { revalidate: 300 } }
  );
  const gambar = b?.gambar?.asset ? { asset: b.gambar.asset } : null;
  const titik = b?.gambar?.hotspot;
  return {
    gambar: gambar ? urlFor(gambar).width(2400).auto("format").url() : "/img/hero-home.webp",
    fokus: gambar ? (titik ? `${persen(titik.x)} ${persen(titik.y)}` : "center") : "90% center",
    video: b?.video ?? null,
    videoPonsel: b?.videoPonsel ?? null,
  };
}
