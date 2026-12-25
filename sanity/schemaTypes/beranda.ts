import { defineField, defineType } from "sanity";

/** ID tetap: hanya ada satu dokumen tampilan beranda. */
export const ID_BERANDA = "beranda";

const MAKS_MB = 12;

const berkasVideo = (name: string, title: string, description: string) =>
  defineField({
    name,
    title,
    description,
    type: "file",
    options: { accept: "video/mp4,video/webm" },
    validation: (rule) =>
      rule.custom(async (nilai, { getClient }) => {
        const ref = (nilai as { asset?: { _ref?: string } } | undefined)?.asset?._ref;
        if (!ref) return true;
        const ukuran = await getClient({ apiVersion: "2026-11-06" }).fetch<number | null>("*[_id == $ref][0].size", {
          ref,
        });
        return (ukuran ?? 0) <= MAKS_MB * 1024 * 1024 || `Ukuran video maksimal ${MAKS_MB} MB supaya beranda tetap cepat.`;
      }),
  });

/** Gambar dan video latar di bagian paling atas beranda. */
export const berandaType = defineType({
  name: "beranda",
  title: "Tampilan Beranda",
  type: "document",
  fields: [
    berkasVideo(
      "video",
      "Video latar",
      `MP4 (H.264) mendatar, 10–20 detik, maksimal ${MAKS_MB} MB. Diputar berulang tanpa suara. Kosongkan untuk memakai gambar saja.`
    ),
    berkasVideo(
      "videoPonsel",
      "Video latar untuk ponsel",
      "Opsional, posisi tegak (9:16). Bila kosong, ponsel memakai video di atas dan memotong sisinya."
    ),
    defineField({
      name: "gambar",
      title: "Gambar latar",
      description:
        "Tampil sebelum video siap, dan untuk pengunjung yang mematikan animasi atau menghemat data. Atur titik fokusnya ke orang atau busana.",
      type: "image",
      options: { hotspot: true },
    }),
  ],
  preview: { prepare: () => ({ title: "Tampilan Beranda" }) },
});
