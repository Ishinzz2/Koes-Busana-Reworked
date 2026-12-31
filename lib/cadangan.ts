import "server-only";
import { gzipSync } from "node:zlib";
import { del, list, put } from "@vercel/blob";
import { blobSiap } from "@/lib/berkas";
import { logger } from "@/lib/logger";
import { apiVersion, dataset, modeLokal, projectId } from "@/sanity/lib/konfigurasi";

const FOLDER = "cadangan/";
const DISIMPAN = 14;

/**
 * Salin seluruh isi database ke Vercel Blob privat, satu berkas per hari, 14 hari terakhir.
 * Foto produk tidak ikut; `npm run cadangkan` menyimpannya juga.
 */
export async function cadangkanDatabase(): Promise<{ dilewati: string } | { dokumen: number; dihapus: number }> {
  if (modeLokal) return { dilewati: "Mode lokal" };
  if (!blobSiap) return { dilewati: "Vercel Blob belum aktif" };
  const res = await fetch(`https://${projectId}.api.sanity.io/v${apiVersion.replace(/^v/, "")}/data/export/${dataset}`, {
    headers: { Authorization: `Bearer ${process.env.SANITY_API_WRITE_TOKEN}` },
    cache: "no-store",
    signal: AbortSignal.timeout(50_000),
  });
  if (!res.ok) throw new Error(`Ekspor database gagal (${res.status})`);
  const baris = (await res.text()).split("\n").filter(Boolean);
  // Ekspor yang terputus di tengah tidak boleh menggantikan cadangan yang utuh.
  for (const b of baris) JSON.parse(b);
  await put(`${FOLDER}${new Date().toISOString().slice(0, 10)}.ndjson.gz`, gzipSync(baris.join("\n")), {
    access: "private",
    contentType: "application/gzip",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  const { blobs } = await list({ prefix: FOLDER });
  const lama = blobs.map((b) => b.pathname).sort().reverse().slice(DISIMPAN);
  if (lama.length > 0) await del(lama);
  logger.info("Database dicadangkan", { dokumen: baris.length });
  return { dokumen: baris.length, dihapus: lama.length };
}
