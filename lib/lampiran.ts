import "server-only";
import { GalatApi, wajib } from "@/lib/api";
import { simpanBukti, type FolderBerkas } from "@/lib/berkas";
import { MAKS_BYTE_BUKTI, MAKS_GAMBAR_REVISI, MAKS_TOTAL_REVISI, kenaliGambar } from "@/lib/bukti";
import { teks } from "@/lib/validation";

export type LampiranTersimpan = { _key: string; _type: "lampiranRevisi"; kunci: string; catatan?: string };

/** Baca form multipart, menolak kiriman yang terlalu besar sebelum isinya dibaca. */
export async function bacaFormUnggahan(request: Request): Promise<FormData> {
  if (Number(request.headers.get("content-length") ?? 0) > MAKS_TOTAL_REVISI + 200_000) {
    throw new GalatApi(413, "Total ukuran foto terlalu besar. Kurangi jumlah foto.");
  }
  const form = await request.formData().catch(() => null);
  if (!form) throw new GalatApi(400, "Data tidak valid");
  return form;
}

type LampiranTerbaca = { bytes: Uint8Array; ekstensi: string; catatan: string | null };

/** Foto (`gambar`) dan catatannya (`catatanGambar`), diperiksa dari isi berkasnya. */
export async function bacaLampiran(form: FormData): Promise<LampiranTerbaca[]> {
  const gambar = form.getAll("gambar");
  const catatan = form.getAll("catatanGambar");
  if (gambar.length > MAKS_GAMBAR_REVISI) throw new GalatApi(400, `Maksimal ${MAKS_GAMBAR_REVISI} foto`);
  return Promise.all(
    gambar.map(async (g, i) => {
      if (!(g instanceof File)) throw new GalatApi(400, "Lampiran harus berupa foto");
      if (g.size > MAKS_BYTE_BUKTI) throw new GalatApi(413, "Ukuran tiap foto maksimal 1,5 MB");
      const c = catatan[i];
      const bytes = new Uint8Array(await g.arrayBuffer());
      const ekstensi = kenaliGambar(bytes);
      if (!ekstensi) throw new GalatApi(400, `Foto ${i + 1} bukan PNG, JPG, atau WebP yang valid`);
      return {
        bytes,
        ekstensi,
        catatan: c ? wajib(teks(c, { maks: 300, label: `Catatan foto ${i + 1}` })) || null : null,
      };
    })
  );
}

/** Dipanggil setelah semua pemeriksaan lolos, supaya tidak ada berkas tak bertuan. */
export async function simpanLampiran(
  lampiran: LampiranTerbaca[],
  folder: FolderBerkas
): Promise<LampiranTersimpan[]> {
  const kunci = await Promise.all(lampiran.map((l) => simpanBukti(l.bytes, l.ekstensi, folder)));
  return kunci.map((k, i) => ({
    _key: k.split("/")[1].split(".")[0].slice(0, 12),
    _type: "lampiranRevisi",
    kunci: k,
    catatan: lampiran[i].catatan ?? undefined,
  }));
}
