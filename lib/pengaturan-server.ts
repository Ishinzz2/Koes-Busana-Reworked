import "server-only";
import { cache } from "react";
import { sanityServerClient } from "@/sanity/lib/server";
import { idPrivat } from "@/sanity/lib/privat";
import { penyimpananBuktiSiap } from "@/lib/berkas";
import { isianDari, pengaturanDari, type IsianPengaturan, type PengaturanDb } from "@/lib/pengaturan";
import { KATEGORI_DASAR, LABEL_DASAR } from "@/lib/ukuran";

/** Hanya ada satu dokumen. ID privat karena berisi email admin. */
const ID = idPrivat("pengaturan", "toko");

const baca = () =>
  sanityServerClient.fetch<PengaturanDb | null>(
    `*[_type == "pengaturan" && _id == $id][0]{
      alamat, alamatLengkap, jam, whatsapp, bankNama, bankNomor, bankAtasNama,
      dpPersen, batasBayarMenit, batasTanganiJam, emailAdmin,
      ukuranDasar[]{ kategori, ukuran, nilai }
    }`,
    { id: ID }
  );

/**
 * Pengaturan terbaru, dibaca paling banyak sekali per permintaan. Halaman statis
 * menyimpannya saat dibangun dan diperbarui oleh `revalidatePath` saat admin menyimpan.
 */
export const ambilPengaturan = cache(async () => {
  const p = pengaturanDari(await baca());
  // Tanpa penyimpanan bukti, pelanggan sudah mentransfer tetapi tidak bisa mengunggah.
  return penyimpananBuktiSiap ? p : { ...p, rekening: null };
});

export const ambilIsianPengaturan = async () => isianDari(await baca());

export async function simpanPengaturan(isi: IsianPengaturan, adminId: string) {
  const { angkaDasar, ...sisa } = isi;
  const tx = sanityServerClient.transaction();
  tx.createOrReplace({
    _id: ID,
    _type: "pengaturan",
    ...sisa,
    ukuranDasar: KATEGORI_DASAR.flatMap((kategori) =>
      LABEL_DASAR.map((ukuran) => ({
        _key: `${kategori}-${ukuran}`,
        _type: "barisUkuranDasar",
        kategori,
        ukuran,
        nilai: angkaDasar[kategori][ukuran],
      }))
    ),
    diubahOleh: { _type: "reference", _ref: adminId },
    diubahAt: new Date().toISOString(),
  });
  await tx.commit();
}
