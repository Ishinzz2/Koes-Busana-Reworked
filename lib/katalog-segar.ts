import "server-only";
import { TIPE_PUBLIK } from "@/sanity/lib/privat";
import { sanityServerClient } from "@/sanity/lib/server";

let terakhir: string | null = null;

/** True bila katalog berubah sejak panggilan sebelumnya. */
export async function katalogBerubah(): Promise<boolean> {
  const sidik = JSON.stringify(
    await sanityServerClient.fetch(
      `{ "jumlah": count(*[_type in $tipe]), "terbaru": *[_type in $tipe] | order(_updatedAt desc)[0]._updatedAt }`,
      { tipe: [...TIPE_PUBLIK] },
      { cache: "no-store" }
    )
  );
  if (sidik === terakhir) return false;
  terakhir = sidik;
  return true;
}
