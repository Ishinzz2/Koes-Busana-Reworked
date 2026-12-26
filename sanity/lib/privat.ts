/**
 * Aturan dokumen privat.
 *
 * Dataset Sanity paket gratis selalu publik: siapa pun yang tahu Project ID
 * bisa membaca dokumen lewat API. Pengecualiannya adalah dokumen yang `_id`-nya
 * mengandung titik; dokumen itu hanya terbaca dengan token. Karena itu setiap
 * tipe di luar konten katalog WAJIB memakai awalan `privat.`.
 */
export const TIPE_PUBLIK = ["product", "category", "beranda"] as const;

const AWALAN = "privat.";

export function tipePublik(tipe: string): boolean {
  return (TIPE_PUBLIK as readonly string[]).includes(tipe);
}

export function idPrivat(tipe: string, kunci: string = crypto.randomUUID()): string {
  return `${AWALAN}${tipe}.${kunci}`;
}

type DokumenMasukan = { _type: string; _id?: string };

/** Isi `_id` privat bila kosong; tolak `_id` publik untuk tipe sensitif. */
export function pastikanIdPrivat<T extends DokumenMasukan>(dokumen: T): T {
  if (tipePublik(dokumen._type)) return dokumen;
  if (!dokumen._id) return { ...dokumen, _id: idPrivat(dokumen._type) };
  if (!dokumen._id.startsWith(AWALAN)) {
    throw new Error(`Dokumen "${dokumen._type}" wajib memakai _id berawalan "${AWALAN}"`);
  }
  return dokumen;
}
