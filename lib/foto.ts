import "server-only";
import { ambilProdukBySlugs } from "@/lib/katalog";

/** Foto utama per slug untuk baris item pesanan. */
export async function petaFoto(slugs: (string | null | undefined)[]): Promise<Record<string, string>> {
  const unik = [...new Set(slugs.filter((s): s is string => Boolean(s)))];
  const produk = await ambilProdukBySlugs(unik);
  return Object.fromEntries(produk.flatMap((p) => (p.foto[0] ? [[p.slug, p.foto[0]]] : [])));
}
