import { defineField, defineType } from "sanity";
import { formatRupiah, formatTanggal } from "../../lib/format";

/**
 * Uang yang sudah dikembalikan ke pelanggan. Dibuat bersama perubahan
 * `jumlahDikembalikan` di invoice lewat lib/pengembalian-server.ts.
 */
export const pengembalianType = defineType({
  name: "pengembalian",
  title: "Pengembalian Dana",
  type: "document",
  fields: [
    defineField({
      name: "order",
      title: "Pesanan",
      type: "reference",
      to: [{ type: "order" }],
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "jumlah", title: "Jumlah (Rp)", type: "number", validation: (rule) => rule.required().min(1) }),
    defineField({ name: "tanggal", title: "Tanggal Dikembalikan", type: "date", validation: (rule) => rule.required() }),
    defineField({
      name: "metode",
      title: "Cara",
      type: "string",
      options: {
        list: [
          { title: "Transfer bank", value: "transfer" },
          { title: "Tunai di toko", value: "tunai" },
          { title: "Lewat Midtrans", value: "midtrans" },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "referensi", title: "Nomor Referensi atau Keterangan", type: "string" }),
    defineField({ name: "buktiKunci", title: "Kunci Berkas Bukti", type: "string", readOnly: true }),
    defineField({ name: "dicatatOleh", title: "Dicatat Oleh", type: "reference", to: [{ type: "user" }] }),
    defineField({ name: "createdAt", title: "Dibuat", type: "datetime" }),
  ],
  preview: {
    select: { jumlah: "jumlah", tanggal: "tanggal", nomor: "order.nomorPesanan" },
    prepare: ({ jumlah, tanggal, nomor }) => ({
      title: formatRupiah(jumlah ?? 0),
      subtitle: [nomor, formatTanggal(tanggal)].filter(Boolean).join(" · "),
    }),
  },
});
