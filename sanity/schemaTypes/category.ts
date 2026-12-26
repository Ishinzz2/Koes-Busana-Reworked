import { defineField, defineType } from "sanity";
import { periksaKonten } from "../../lib/konten";
import { aturanKonten } from "../aturan";
import { BarisKonten, FormKonten } from "../form-konten";

export const categoryType = defineType({
  name: "category",
  title: "Kategori",
  type: "document",
  components: { input: FormKonten, preview: BarisKonten },
  fields: [
    defineField({
      name: "title",
      title: "Nama kategori (wajib)",
      type: "string",
      validation: (rule) => rule.custom(aturanKonten("category", "title")),
    }),
    defineField({
      name: "description",
      title: "Kalimat pendek",
      description: "Tampil di kartu kategori di beranda, misalnya: Rapi untuk sekolah dan kerja.",
      type: "text",
      rows: 2,
    }),
    defineField({
      name: "urutan",
      title: "Urutan tampil",
      type: "number",
      description: "1 tampil paling depan.",
    }),
    // Terisi sendiri dari nama kategori, lihat useSlugOtomatis.
    defineField({ name: "slug", title: "Alamat halaman", type: "slug", hidden: true }),
  ],
  preview: {
    select: { id: "_id", title: "title", subtitle: "description" },
    prepare: ({ id, title, subtitle }) => ({
      title,
      subtitle,
      idKonten: id,
      jumlahKurang: periksaKonten("category", { title }).length,
    }),
  },
});
