import "server-only";
import { TIPE_PUBLIK } from "@/sanity/lib/privat";
import { sanityPublicClient, sanityServerClient } from "@/sanity/lib/server";

const sidikQuery = `{
  "jumlah": count(*[_type in $tipe]),
  "terbaru": *[_type in $tipe] | order(_updatedAt desc)[0]._updatedAt
}`;

const sidik = async (klien: Pick<typeof sanityPublicClient, "fetch">) =>
  JSON.stringify(await klien.fetch(sidikQuery, { tipe: [...TIPE_PUBLIK] }, { cache: "no-store" }));

let terakhir: string | null = null;

/**
 * True bila katalog berubah sejak panggilan sebelumnya. Situs membaca katalog lewat CDN
 * Sanity yang bisa tertinggal beberapa detik setelah Publish, jadi ditunggu dulu sampai
 * sama dengan sumbernya; kalau tidak, cache situs terisi data lama lagi.
 */
export async function katalogBerubah(maks = 8, jedaMs = 1000): Promise<boolean> {
  const sumber = await sidik(sanityServerClient);
  if (sumber === terakhir) return false;
  for (let i = 0; i < maks && (await sidik(sanityPublicClient)) !== sumber; i++) {
    await new Promise((r) => setTimeout(r, jedaMs));
  }
  terakhir = sumber;
  return true;
}
