import { defineField, defineType } from "sanity";

// Daftar keinginan pelanggan, disimpan per pengguna agar tetap ada saat
// berpindah perangkat. Disimpan sebagai slug produk (ringan, tanpa relasi
// ketat) karena katalog sudah diakses lewat slug.
export const wishesType = defineType({
  name: "wishes",
  title: "Wishlist",
  type: "document",
  fields: [
    defineField({
      name: "user",
      title: "Pengguna",
      type: "reference",
      to: [{ type: "user" }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slugs",
      title: "Slug produk",
      type: "array",
      of: [{ type: "string" }],
    }),
  ],
  preview: {
    select: { title: "user.name", slugs: "slugs" },
    prepare: ({ title, slugs }) => ({
      title,
      subtitle: Array.isArray(slugs) ? slugs.join(", ") : undefined,
    }),
  },
});