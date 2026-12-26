import { defineField, defineType } from "sanity";
import { SlugOtomatis } from "../slug-otomatis";

export const categoryType = defineType({
  name: "category",
  title: "Kategori",
  type: "document",
  components: { input: SlugOtomatis },
  fields: [
    defineField({
      name: "title",
      title: "Nama kategori",
      type: "string",
      validation: (rule) => rule.required().min(2).max(60).error("Isi nama kategori, 2 sampai 60 huruf."),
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
    // Terisi sendiri dari nama kategori, lihat SlugOtomatis.
    defineField({ name: "slug", title: "Alamat halaman", type: "slug", hidden: true }),
  ],
  preview: {
    select: { title: "title", subtitle: "description" },
  },
});
