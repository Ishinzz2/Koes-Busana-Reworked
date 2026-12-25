import { defineField, defineType } from "sanity";
import { labelStatusBayar } from "../../lib/admin-labels";
import { formatRupiah, formatTanggal } from "../../lib/format";

// TIGA TABEL TRANSAKSI (kebutuhan tugas: transaksi lewat 3 tabel):
//   1. invoice           — tagihan per pesanan (total, DP, dibayar, sisa, status)
//   2. payment           — transaksi pembayaran yang masuk (sudah ada)
//   3. paymentAllocation — alokasi setiap pembayaran ke invoice
// Ketiganya ditulis dalam SATU transaksi Sanity (atomik) di lib/invoice.ts,
// sehingga saldo invoice dan status bayar pesanan tidak pernah setengah jadi.

export const invoiceType = defineType({
  name: "invoice",
  title: "Invoice",
  type: "document",
  fields: [
    defineField({
      name: "order",
      title: "Pesanan",
      type: "reference",
      to: [{ type: "order" }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "nomorInvoice",
      title: "Nomor Invoice",
      type: "string",
      validation: (rule) => rule.required().min(3).max(40),
    }),
    defineField({
      name: "totalTagihan",
      title: "Total Tagihan",
      type: "number",
      validation: (rule) => rule.required().min(0),
    }),
    defineField({
      name: "dpPersen",
      title: "Persentase DP",
      type: "number",
      initialValue: 50,
      validation: (rule) => rule.required().min(0).max(100),
    }),
    defineField({
      name: "jumlahDP",
      title: "Jumlah DP",
      type: "number",
      validation: (rule) => rule.required().min(0),
    }),
    defineField({
      name: "jumlahDibayar",
      title: "Jumlah Dibayar (valid)",
      type: "number",
      initialValue: 0,
      validation: (rule) => rule.required().min(0),
    }),
    defineField({
      name: "jumlahDikembalikan",
      title: "Jumlah Dikembalikan",
      type: "number",
      initialValue: 0,
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: "sisaTagihan",
      title: "Sisa Tagihan",
      type: "number",
      validation: (rule) => rule.required().min(0),
    }),
    defineField({
      name: "statusBayar",
      title: "Status Bayar",
      type: "string",
      options: {
        list: [
          { title: "Belum bayar", value: "belum_bayar" },
          { title: "DP belum tertutup", value: "kurang_dp" },
          { title: "DP terbayar", value: "dp_terbayar" },
          { title: "Lunas", value: "lunas" },
          { title: "Kelebihan bayar", value: "lebih" },
        ],
      },
      initialValue: "belum_bayar",
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "createdAt", title: "Dibuat", type: "datetime" }),
    defineField({ name: "updatedAt", title: "Diperbarui", type: "datetime" }),
  ],
  preview: {
    select: { title: "nomorInvoice", status: "statusBayar", total: "totalTagihan", sisa: "sisaTagihan" },
    prepare: ({ title, status, total, sisa }) => ({
      title,
      subtitle: [labelStatusBayar[status], formatRupiah(total ?? 0), sisa > 0 && `sisa ${formatRupiah(sisa)}`]
        .filter(Boolean)
        .join(" · "),
    }),
  },
});

export const paymentAllocationType = defineType({
  name: "paymentAllocation",
  title: "Alokasi Pembayaran",
  type: "document",
  fields: [
    defineField({
      name: "payment",
      title: "Pembayaran",
      type: "reference",
      to: [{ type: "payment" }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "invoice",
      title: "Invoice",
      type: "reference",
      to: [{ type: "invoice" }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "komponen",
      title: "Komponen",
      type: "string",
      options: {
        list: [
          { title: "DP", value: "dp" },
          { title: "Pelunasan", value: "pelunasan" },
          { title: "Pembayaran penuh", value: "penuh" },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "jumlah",
      title: "Jumlah",
      type: "number",
      validation: (rule) => rule.required().min(0),
    }),
    defineField({ name: "createdAt", title: "Dibuat", type: "datetime" }),
  ],
  preview: {
    select: { title: "komponen", subtitle: "jumlah" },
  },
});

/**
 * Counter nomor pesanan per hari (A3).
 *
 * Nomor pesanan sebelumnya memakai 4 karakter acak + cek-then-create, yang
 * bisa tabrakan saat dua permintaan masuk bersamaan. Sekarang nomor diambil
 * dari dokumen counter ini dengan operator `inc()` yang dievaluasi atomik di
 * server Sanity, sehingga dua request tidak mungkin mendapat nomor sama.
 */
export const orderCounterType = defineType({
  name: "orderCounter",
  title: "Counter Nomor Pesanan",
  type: "document",
  fields: [
    defineField({ name: "tanggal", title: "Tanggal (YYMMDD)", type: "string" }),
    defineField({ name: "urutan", title: "Urutan Terakhir", type: "number" }),
  ],
  preview: { select: { title: "tanggal", subtitle: "urutan" } },
});

/** Pengeluaran operasional di luar bahan (sewa, listrik, upah, dan lain-lain). */
export const expenseType = defineType({
  name: "expense",
  title: "Pengeluaran Operasional",
  type: "document",
  fields: [
    defineField({ name: "tanggal", title: "Tanggal", type: "date", validation: (rule) => rule.required() }),
    defineField({
      name: "kategori",
      title: "Kategori",
      type: "string",
      validation: (rule) => rule.required().min(2).max(60),
    }),
    defineField({ name: "jumlah", title: "Jumlah (Rp)", type: "number", validation: (rule) => rule.required().min(1) }),
    defineField({ name: "catatan", title: "Catatan", type: "text", rows: 2 }),
    defineField({ name: "createdAt", title: "Dibuat", type: "datetime" }),
  ],
  preview: {
    select: { title: "kategori", tanggal: "tanggal", jumlah: "jumlah" },
    prepare: ({ title, tanggal, jumlah }) => ({
      title,
      subtitle: `${formatRupiah(jumlah ?? 0)} · ${formatTanggal(tanggal)}`,
    }),
  },
});
