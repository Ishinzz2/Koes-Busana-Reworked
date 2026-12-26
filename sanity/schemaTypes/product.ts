import { defineField, defineType } from "sanity";
import { formatRupiah } from "../../lib/format";
import { JENIS_BUSANA } from "../../lib/jenis";
import { KELOMPOK_UKURAN, LABEL_DASAR, NAMA_UKURAN, labelKelompok } from "../../lib/ukuran";
import { NAMA_WARNA } from "../../lib/warna";
import { SlugOtomatis } from "../slug-otomatis";

export const productType = defineType({
  name: "product",
  title: "Produk",
  type: "document",
  components: { input: SlugOtomatis },
  // Tab Utama cukup untuk menjual produk; dua tab lain boleh dilewati.
  groups: [
    { name: "utama", title: "Utama", default: true },
    { name: "keterangan", title: "Keterangan" },
    { name: "lanjutan", title: "Lanjutan (boleh dilewati)" },
  ],
  fields: [
    defineField({
      name: "name",
      title: "Nama produk",
      type: "string",
      group: "utama",
      validation: (rule) => rule.required().min(2).max(100).error("Isi nama produk, 2 sampai 100 huruf."),
    }),
    defineField({
      name: "images",
      title: "Foto produk",
      description: "Foto pertama menjadi foto utama. Geser untuk mengubah urutannya.",
      type: "array",
      group: "utama",
      of: [{ type: "image", options: { hotspot: true } }],
      options: { layout: "grid" },
      validation: (rule) =>
        rule.custom((foto) => (foto as unknown[] | undefined)?.length ? true : "Produk ini belum punya foto.").warning(),
    }),
    defineField({
      name: "price",
      title: "Harga (Rp)",
      type: "number",
      group: "utama",
      description: "Tulis angkanya saja, misalnya 150000. Kosongkan bila harganya perlu dibicarakan dulu.",
      validation: (rule) => rule.min(0).integer().error("Tulis angka saja, tanpa titik atau koma."),
    }),
    defineField({
      name: "category",
      title: "Untuk siapa",
      type: "reference",
      group: "utama",
      to: [{ type: "category" }],
      options: { disableNew: true },
      validation: (rule) => rule.required().error("Pilih kategorinya."),
    }),
    defineField({
      name: "jenis",
      title: "Jenis baju",
      type: "string",
      group: "utama",
      options: { list: JENIS_BUSANA.map((j) => j.nama) },
    }),
    defineField({
      name: "sizes",
      title: "Ukuran yang dijual",
      type: "array",
      group: "utama",
      of: [{ type: "string" }],
      options: { list: [...LABEL_DASAR], layout: "grid" },
      validation: (rule) => rule.required().min(1).unique().error("Centang minimal satu ukuran."),
    }),
    defineField({
      name: "isAvailable",
      title: "Dijual di website",
      description: "Matikan untuk menyembunyikan produk tanpa menghapusnya.",
      type: "boolean",
      group: "utama",
      initialValue: true,
    }),
    defineField({
      name: "description",
      title: "Deskripsi",
      description: "Ceritakan model dan kelebihannya dalam satu atau dua kalimat.",
      type: "text",
      rows: 4,
      group: "keterangan",
    }),
    defineField({
      name: "warna",
      title: "Pilihan warna",
      type: "array",
      group: "keterangan",
      of: [{ type: "string" }],
      description: "Centang hanya warna yang benar-benar bisa dipesan pelanggan.",
      options: { list: [...NAMA_WARNA], layout: "grid" },
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: "bahan",
      title: "Bahan kain",
      description: "Misalnya Katun atau Linen.",
      type: "string",
      group: "keterangan",
    }),
    defineField({
      name: "pengerjaan",
      title: "Lama pengerjaan",
      type: "string",
      group: "keterangan",
      initialValue: "3–7 hari",
    }),
    defineField({
      name: "perawatan",
      title: "Cara merawat",
      type: "string",
      group: "keterangan",
      description: "Misalnya: cuci dengan air dingin, setrika suhu sedang.",
    }),
    defineField({
      name: "berat",
      title: "Berat per potong (gram)",
      type: "number",
      group: "keterangan",
      description: "Membantu pelanggan memperkirakan ongkos kirim.",
      validation: (rule) => rule.positive().integer().error("Tulis angka saja, misalnya 250."),
    }),
    defineField({
      name: "kelompokUkuran",
      title: "Ukuran badan yang diminta",
      type: "string",
      group: "lanjutan",
      description: "Untuk pelanggan yang mengisi ukuran badan sendiri. Bila kosong, mengikuti jenis bajunya.",
      options: { list: KELOMPOK_UKURAN.map((value) => ({ value, title: labelKelompok[value] })) },
    }),
    defineField({
      name: "tabelUkuran",
      title: "Ukuran khusus produk ini (cm)",
      description:
        "Isi hanya bila potongannya berbeda dari ukuran biasa. Tambah satu baris untuk tiap ukuran yang berbeda. Bila kosong, angka S sampai XXL mengikuti panel admin, menu Pengaturan.",
      type: "array",
      group: "lanjutan",
      validation: (rule) =>
        rule.custom((baris, { document }) => {
          const ada = (document?.sizes as string[] | undefined) ?? [];
          const nama = ((baris ?? []) as { ukuran?: string }[]).map((b) => b.ukuran);
          const asing = nama.find((n) => n && !ada.includes(n));
          if (asing) return `Ukuran ${asing} belum dicentang di Ukuran yang dijual.`;
          return new Set(nama).size === nama.length || "Ada ukuran yang ditulis dua kali.";
        }),
      of: [
        {
          type: "object",
          name: "barisUkuran",
          title: "Ukuran",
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
                  title: "Angka",
                  fields: [
                    defineField({
                      name: "namaUkuran",
                      title: "Bagian yang diukur",
                      type: "string",
                      options: { list: [...NAMA_UKURAN] },
                      validation: (rule) => rule.required().error("Pilih bagian yang diukur."),
                    }),
                    defineField({
                      name: "nilai",
                      title: "Panjang (cm)",
                      type: "number",
                      validation: (rule) => rule.required().min(1).max(500).error("Isi 1 sampai 500 cm."),
                    }),
                  ],
                  preview: {
                    select: { nama: "namaUkuran", nilai: "nilai" },
                    prepare: ({ nama, nilai }) => ({ title: `${nama ?? "Bagian"}: ${nilai ?? "-"} cm` }),
                  },
                },
              ],
            }),
          ],
        },
      ],
    }),
    // Terisi sendiri dari nama produk, lihat SlugOtomatis.
    defineField({ name: "slug", title: "Alamat halaman", type: "slug", hidden: true, group: "lanjutan" }),
  ],
  orderings: [
    { title: "Nama A–Z", name: "nama", by: [{ field: "name", direction: "asc" }] },
    { title: "Terbaru", name: "terbaru", by: [{ field: "_createdAt", direction: "desc" }] },
    { title: "Harga terendah", name: "harga", by: [{ field: "price", direction: "asc" }] },
  ],
  preview: {
    select: { title: "name", media: "images.0", harga: "price", kategori: "category.title", dijual: "isAvailable" },
    prepare: ({ title, media, harga, kategori, dijual }) => ({
      title,
      media,
      subtitle: [dijual === false && "Tidak dijual", harga ? formatRupiah(harga) : "Harga konsultasi", kategori]
        .filter(Boolean)
        .join(" · "),
    }),
  },
});
