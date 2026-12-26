import { defineField, defineType } from "sanity";
import { JENIS_BUSANA } from "../../lib/jenis";
import { KELOMPOK_UKURAN, LABEL_DASAR, NAMA_UKURAN, labelKelompok } from "../../lib/ukuran";
import { NAMA_WARNA } from "../../lib/warna";

export const productType = defineType({
  name: "product",
  title: "Produk",
  type: "document",
  fieldsets: [
    {
      name: "ukuranKhusus",
      title: "Ukuran khusus (opsional, boleh dilewati)",
      description: "Bila kosong, angka S sampai XXL mengikuti panel admin, menu Pengaturan.",
      options: { collapsible: true, collapsed: true },
    },
  ],
  fields: [
    defineField({
      name: "name",
      title: "Nama produk",
      type: "string",
      validation: (rule) => rule.required().min(2).max(100),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: { source: "name", maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "description",
      title: "Deskripsi produk",
      type: "text",
      rows: 4,
    }),
    defineField({
      name: "price",
      title: "Harga (Rupiah)",
      type: "number",
      description: "Kosongkan untuk harga konsultasi.",
      validation: (rule) => rule.min(0).integer(),
    }),
    defineField({
      name: "category",
      title: "Kategori",
      type: "reference",
      to: [{ type: "category" }],
    }),
    defineField({
      name: "sizes",
      title: "Ukuran tersedia",
      type: "array",
      of: [{ type: "string" }],
      description: "Centang ukuran yang dijual.",
      options: { list: [...LABEL_DASAR] },
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: "tabelUkuran",
      title: "Ukuran khusus produk ini (cm)",
      description:
        "Isi hanya bila potongan produk ini berbeda dari ukuran biasa. Tambah satu baris untuk tiap ukuran yang berbeda.",
      type: "array",
      fieldset: "ukuranKhusus",
      validation: (rule) =>
        rule.custom((baris, { document }) => {
          const ada = (document?.sizes as string[] | undefined) ?? [];
          const nama = ((baris ?? []) as { ukuran?: string }[]).map((b) => b.ukuran);
          const asing = nama.find((n) => !n || !ada.includes(n));
          if (nama.length > 0 && asing !== undefined) return `Ukuran "${asing}" belum dicentang di Ukuran tersedia.`;
          return new Set(nama).size === nama.length || "Ada ukuran yang ditulis dua kali.";
        }),
      of: [
        {
          type: "object",
          name: "barisUkuran",
          fields: [
            defineField({
              name: "ukuran",
              title: "Ukuran",
              type: "string",
              options: { list: [...LABEL_DASAR] },
              validation: (rule) => rule.required().error("Pilih ukurannya, atau hapus baris ini."),
            }),
            defineField({
              name: "angka",
              title: "Angka",
              type: "array",
              of: [
                {
                  type: "object",
                  name: "angkaUkuran",
                  fields: [
                    defineField({
                      name: "namaUkuran",
                      title: "Titik ukur",
                      type: "string",
                      options: { list: [...NAMA_UKURAN] },
                      validation: (rule) => rule.required(),
                    }),
                    defineField({
                      name: "nilai",
                      title: "Nilai (cm)",
                      type: "number",
                      validation: (rule) => rule.required().min(1).max(500),
                    }),
                  ],
                  preview: {
                    select: { nama: "namaUkuran", nilai: "nilai" },
                    prepare: ({ nama, nilai }) => ({ title: `${nama ?? "Titik ukur"}: ${nilai ?? "-"} cm` }),
                  },
                },
              ],
            }),
          ],
        },
      ],
    }),
    defineField({
      name: "images",
      title: "Foto produk",
      type: "array",
      of: [{ type: "image", options: { hotspot: true } }],
    }),
    defineField({
      name: "jenis",
      title: "Jenis busana",
      type: "string",
      description: "Dipakai filter jenis baju di katalog.",
      options: { list: JENIS_BUSANA.map((j) => j.nama) },
    }),
    defineField({
      name: "kelompokUkuran",
      title: "Ukuran badan yang dibutuhkan",
      type: "string",
      description:
        "Menentukan ukuran yang wajib diisi pelanggan. Bila kosong, ditebak dari jenis busana.",
      options: { list: KELOMPOK_UKURAN.map((value) => ({ value, title: labelKelompok[value] })) },
    }),
    defineField({ name: "bahan", title: "Bahan", type: "string" }),
    defineField({
      name: "warna",
      title: "Warna",
      type: "array",
      of: [{ type: "string" }],
      description: "Bisa dipilih pelanggan saat memesan, dan dipakai filter warna di katalog.",
      options: { list: [...NAMA_WARNA] },
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: "berat",
      title: "Berat per potong (gram)",
      type: "number",
      description: "Tampil di detail produk, untuk memperkirakan ongkos kirim.",
      validation: (rule) => rule.positive().integer(),
    }),
    defineField({
      name: "perawatan",
      title: "Cara merawat",
      type: "string",
      description: "Misalnya: cuci dengan air dingin, setrika suhu sedang.",
    }),
    defineField({
      name: "pengerjaan",
      title: "Estimasi pengerjaan",
      type: "string",
      initialValue: "3–7 hari",
    }),
    defineField({
      name: "isAvailable",
      title: "Produk tersedia",
      type: "boolean",
      initialValue: true,
    }),
  ],
  preview: {
    select: {
      title: "name",
      media: "images.0",
      subtitle: "price",
    },
    prepare({ title, media, subtitle }) {
      return {
        title,
        media,
        subtitle:
          typeof subtitle === "number"
            ? `Rp ${subtitle.toLocaleString("id-ID")}`
            : "Harga belum diatur",
      };
    },
  },
});
