import "server-only";
import { createClient, type SanityClient } from "@sanity/client";
import { apiVersion, dataset, modeLokal, projectId } from "./konfigurasi";
import { klienLokal } from "./lokal";
import { pastikanIdPrivat } from "./privat";

export { modeLokal };

/** Penyimpanan siap ditulis: mode lokal, atau Sanity dengan token tulis. */
export const writeConfigured = modeLokal || Boolean(process.env.SANITY_API_WRITE_TOKEN);

type Transaksi = ReturnType<SanityClient["transaction"]>;
export type KlienServer = Pick<
  SanityClient,
  "fetch" | "getDocument" | "create" | "createIfNotExists" | "patch"
> & { transaction: () => Transaksi };

const dasar: KlienServer = modeLokal
  ? (klienLokal as unknown as KlienServer)
  : createClient({
      projectId,
      dataset,
      apiVersion,
      useCdn: false,
      token: process.env.SANITY_API_WRITE_TOKEN || undefined,
      // Dokumen ber-ID titik hanya muncul di perspektif "raw"/"published"
      // dengan token; draft Studio sengaja tidak ikut terbaca.
      perspective: "published",
    });

function transaksiAman(): Transaksi {
  const tx = dasar.transaction();
  const buat = tx.create.bind(tx);
  const ganti = tx.createOrReplace.bind(tx);
  tx.create = ((d: Parameters<typeof buat>[0]) => buat(pastikanIdPrivat(d))) as typeof tx.create;
  tx.createOrReplace = ((d: Parameters<typeof ganti>[0]) =>
    ganti(pastikanIdPrivat(d))) as typeof tx.createOrReplace;
  return tx;
}

/**
 * Satu-satunya klien tulis aplikasi. Pembuatan dokumen melewati
 * `pastikanIdPrivat`, jadi data pelanggan tidak bisa tersimpan dengan ID yang
 * terbaca publik walaupun pemanggilnya lupa.
 */
export const sanityServerClient: KlienServer = {
  fetch: dasar.fetch.bind(dasar) as KlienServer["fetch"],
  getDocument: dasar.getDocument.bind(dasar) as KlienServer["getDocument"],
  create: ((d: Parameters<KlienServer["create"]>[0]) =>
    dasar.create(pastikanIdPrivat(d))) as KlienServer["create"],
  createIfNotExists: ((d: Parameters<KlienServer["createIfNotExists"]>[0]) =>
    dasar.createIfNotExists(pastikanIdPrivat(d))) as KlienServer["createIfNotExists"],
  patch: dasar.patch.bind(dasar) as KlienServer["patch"],
  transaction: transaksiAman,
};

/**
 * Klien baca konten katalog, tanpa token. Tidak lewat CDN Sanity: isinya bisa tertinggal
 * beberapa detik setelah Publish, dan hasilnya sudah disimpan di cache Next.
 */
export const sanityPublicClient: Pick<SanityClient, "fetch"> = modeLokal
  ? (klienLokal as unknown as SanityClient)
  : createClient({ projectId, dataset, apiVersion, useCdn: false, perspective: "published" });
