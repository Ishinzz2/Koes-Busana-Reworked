import { defineField, defineType } from "sanity";

export const sizeProfileType = defineType({
  name: "sizeProfile",
  title: "Profil Ukuran",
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
      name: "namaPemakai",
      title: "Nama Pemakai",
      type: "string",
      validation: (rule) => rule.required().min(2).max(120),
    }),
    defineField({
      name: "hubungan",
      title: "Hubungan dengan Pemesan",
      type: "string",
      options: {
        list: [
          { title: "Sendiri", value: "sendiri" },
          { title: "Anak", value: "anak" },
          { title: "Pasangan", value: "pasangan" },
          { title: "Keluarga lain", value: "keluarga" },
          { title: "Lainnya", value: "lainnya" },
        ],
      },
      initialValue: "sendiri",
    }),
    defineField({
      name: "ukuran",
      title: "Ukuran",
      type: "array",
      of: [
        {
          type: "object",
          name: "ukuran",
          fields: [
            defineField({ name: "namaUkuran", title: "Nama", type: "string" }),
            defineField({ name: "nilai", title: "Nilai", type: "number" }),
            defineField({ name: "satuan", title: "Satuan", type: "string" }),
          ],
        },
      ],
    }),
    defineField({
      name: "catatan",
      title: "Catatan",
      type: "text",
      rows: 3,
    }),
  ],
  preview: {
    select: {
      title: "namaPemakai",
      subtitle: "user.name",
    },
  },
});
