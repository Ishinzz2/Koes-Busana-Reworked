import { defineArrayMember, defineField, defineType } from "sanity";

/**
 * Pengaturan toko, hanya satu dokumen (`privat.pengaturan.toko`). Diubah lewat
 * /admin/pengaturan supaya nilainya selalu diperiksa; tidak tampil di Studio.
 */
export const pengaturanType = defineType({
  name: "pengaturan",
  title: "Pengaturan Toko",
  type: "document",
  fields: [
    defineField({ name: "alamat", title: "Alamat Singkat", type: "string" }),
    defineField({ name: "alamatLengkap", title: "Alamat Lengkap", type: "string" }),
    defineField({ name: "jam", title: "Jam Buka", type: "string" }),
    defineField({ name: "whatsapp", title: "Nomor WhatsApp", type: "string" }),
    defineField({ name: "bankNama", title: "Nama Bank", type: "string" }),
    defineField({ name: "bankNomor", title: "Nomor Rekening", type: "string" }),
    defineField({ name: "bankAtasNama", title: "Pemilik Rekening", type: "string" }),
    defineField({ name: "dpPersen", title: "Persentase DP", type: "number" }),
    defineField({ name: "batasBayarMenit", title: "Batas Bayar Online (menit)", type: "number" }),
    defineField({ name: "batasTanganiJam", title: "Batas Menangani Pesanan (jam)", type: "number" }),
    defineField({
      name: "emailAdmin",
      title: "Email Penerima Kabar",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
    }),
    defineField({
      name: "ukuranDasar",
      title: "Angka Dasar S/M/L",
      type: "array",
      of: [
        defineArrayMember({
          name: "barisUkuranDasar",
          type: "object",
          fields: [
            defineField({ name: "kategori", title: "Kategori", type: "string" }),
            defineField({ name: "ukuran", title: "Ukuran", type: "string" }),
            defineField({
              name: "nilai",
              title: "Nilai (cm)",
              type: "array",
              of: [defineArrayMember({ type: "number" })],
            }),
          ],
        }),
      ],
    }),
    defineField({ name: "diubahOleh", title: "Diubah Oleh", type: "reference", to: [{ type: "user" }] }),
    defineField({ name: "diubahAt", title: "Diubah Pada", type: "datetime" }),
  ],
  preview: { prepare: () => ({ title: "Pengaturan Toko" }) },
});
