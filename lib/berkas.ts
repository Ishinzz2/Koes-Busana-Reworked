import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { get, put } from "@vercel/blob";
import { folderData } from "@/lib/folder-data";

/**
 * Penyimpanan privat bukti pembayaran.
 *
 * - Produksi: Vercel Blob dengan akses "private". Berkas hanya bisa dibaca
 *   server, lalu diteruskan lewat route yang memeriksa pemilik pesanan.
 * - Lokal: folder `.data/bukti` (tidak ikut Git).
 *
 * Asset Sanity sengaja tidak dipakai karena selalu bisa dibuka lewat URL.
 */

export const blobSiap = Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

/** Vercel tidak punya disk permanen, jadi di sana Blob wajib ada. */
export const penyimpananBuktiSiap = blobSiap || !process.env.VERCEL;

const berkasLokal = (kunci: string) =>
  path.join(folderData(), "bukti", path.basename(kunci));

const MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
};

const polaKunci = /^(?:bukti|revisi|referensi)\/[0-9a-f-]{36}\.(png|jpg|webp)$/;

/** Folder penyimpanan privat: bukti bayar, lampiran revisi, dan referensi desain. */
export type FolderBerkas = "bukti" | "revisi" | "referensi";

export async function simpanBukti(
  bytes: Uint8Array,
  ekstensi: string,
  folder: FolderBerkas = "bukti"
): Promise<string> {
  const kunci = `${folder}/${randomUUID()}.${ekstensi}`;
  if (blobSiap) {
    await put(kunci, Buffer.from(bytes), {
      access: "private",
      contentType: MIME[ekstensi],
      addRandomSuffix: false,
    });
    return kunci;
  }
  if (!penyimpananBuktiSiap) throw new Error("Penyimpanan bukti belum dikonfigurasi");
  await mkdir(path.dirname(berkasLokal(kunci)), { recursive: true });
  await writeFile(berkasLokal(kunci), bytes);
  return kunci;
}

export async function bacaBukti(kunci: string): Promise<{ isi: BodyInit; mime: string } | null> {
  const cocok = polaKunci.exec(kunci);
  if (!cocok) return null;
  const mime = MIME[cocok[1]];
  if (blobSiap) {
    const hasil = await get(kunci, { access: "private" });
    return hasil?.statusCode === 200 ? { isi: hasil.stream, mime } : null;
  }
  try {
    return { isi: new Uint8Array(await readFile(berkasLokal(kunci))), mime };
  } catch {
    return null;
  }
}
