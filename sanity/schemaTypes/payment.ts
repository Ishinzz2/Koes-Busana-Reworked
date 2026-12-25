import { defineField, defineType } from "sanity";
import { labelJenisBayar, labelMetode, labelRevisi, labelStatus, labelVerifikasi } from "../../lib/admin-labels";
import { formatRupiah, formatWaktu } from "../../lib/format";

export const paymentType = defineType({
  name: "payment",
  title: "Pembayaran",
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
      name: "jenis",
      title: "Jenis Pembayaran",
      type: "string",
      options: {
        list: [
          { title: "DP", value: "dp" },
          { title: "Pelunasan", value: "pelunasan" },
          { title: "Penuh", value: "penuh" },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "metode",
      title: "Metode",
      type: "string",
      options: {
        list: [
          { title: "Transfer bank", value: "transfer" },
          { title: "QRIS", value: "qris" },
          { title: "GoPay", value: "gopay" },
          { title: "Tunai di toko", value: "tunai" },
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
    // Berkas bukti tidak disimpan di Sanity karena asset Sanity selalu bisa
    // dibuka lewat URL. Yang disimpan hanya kunci ke penyimpanan privat.
    defineField({
      name: "buktiKunci",
      title: "Kunci Berkas Bukti",
      type: "string",
      readOnly: true,
    }),
    defineField({ name: "catatanPelanggan", title: "Catatan Pelanggan", type: "text", rows: 2 }),
    defineField({ name: "alasanTolak", title: "Alasan Ditolak", type: "text", rows: 2 }),
    defineField({
      name: "midtransOrderId",
      title: "ID Transaksi Midtrans",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "midtransUrl",
      title: "Tautan Bayar Midtrans",
      type: "url",
      readOnly: true,
    }),
    // Batas saat pembayaran dimulai; tidak ikut berubah dengan pengaturan toko.
    defineField({
      name: "batasMenit",
      title: "Batas Bayar (menit)",
      type: "number",
      readOnly: true,
    }),
    defineField({
      name: "diverifikasiOleh",
      title: "Diverifikasi Oleh",
      type: "reference",
      to: [{ type: "user" }],
      readOnly: true,
    }),
    defineField({
      name: "diverifikasiAt",
      title: "Diverifikasi Pada",
      type: "datetime",
      readOnly: true,
    }),
    defineField({
      name: "statusVerifikasi",
      title: "Status Verifikasi",
      type: "string",
      options: {
        list: [
          { title: "Menunggu", value: "pending" },
          { title: "Valid", value: "valid" },
          { title: "Ditolak", value: "ditolak" },
          { title: "Kedaluwarsa", value: "kedaluwarsa" },
        ],
      },
      initialValue: "pending",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "dibayarAt",
      title: "Tanggal Dibayar",
      type: "datetime",
    }),
    defineField({
      name: "catatanVerifikasi",
      title: "Catatan Verifikasi",
      type: "text",
      rows: 2,
      readOnly: true,
      description:
        "Diisi otomatis saat admin memverifikasi pembayaran (hasil pencocokan jumlah).",
    }),
  ],
  preview: {
    select: {
      jenis: "jenis",
      metode: "metode",
      jumlah: "jumlah",
      status: "statusVerifikasi",
      nomor: "order.nomorPesanan",
    },
    prepare: ({ jenis, metode, jumlah, status, nomor }) => ({
      title: `${labelJenisBayar[jenis] ?? "Pembayaran"} ${formatRupiah(jumlah ?? 0)}`,
      subtitle: [labelVerifikasi[status], labelMetode[metode], nomor].filter(Boolean).join(" · "),
    }),
  },
});

export const statusHistoryType = defineType({
  name: "statusHistory",
  title: "Histori Status",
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
      name: "status",
      title: "Status",
      type: "string",
      validation: (rule) => rule.required().min(2).max(30),
    }),
    defineField({
      name: "catatan",
      title: "Catatan",
      type: "text",
      rows: 3,
    }),
    defineField({
      name: "changedBy",
      title: "Diubah Oleh",
      type: "reference",
      to: [{ type: "user" }],
    }),
    defineField({
      name: "changedAt",
      title: "Waktu Perubahan",
      type: "datetime",
      initialValue: () => new Date().toISOString(),
    }),
    defineField({
      name: "otomatis",
      title: "Dicatat Sistem",
      description: "Aktif bila perubahan dilakukan sistem, misalnya pembatalan otomatis.",
      type: "boolean",
      readOnly: true,
    }),
  ],
  preview: {
    select: {
      status: "status",
      pada: "changedAt",
      nomor: "order.nomorPesanan",
    },
    prepare: ({ status, pada, nomor }) => ({
      title: labelStatus[status] ?? status,
      subtitle: [pada && formatWaktu(pada), nomor].filter(Boolean).join(" · "),
    }),
  },
});

export const revisionType = defineType({
  name: "revision",
  title: "Revisi Pesanan",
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
      name: "diajukanOleh",
      title: "Diajukan Oleh",
      type: "string",
      options: {
        list: [
          { title: "Customer", value: "customer" },
          { title: "Admin", value: "admin" },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "deskripsi",
      title: "Deskripsi Revisi",
      type: "text",
      rows: 4,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "status",
      title: "Status Revisi",
      type: "string",
      options: {
        list: [
          { title: "Diajukan", value: "diajukan" },
          { title: "Disetujui", value: "disetujui" },
          { title: "Ditolak", value: "ditolak" },
          { title: "Selesai", value: "selesai" },
        ],
      },
      initialValue: "diajukan",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "createdAt",
      title: "Dibuat Pada",
      type: "datetime",
      initialValue: () => new Date().toISOString(),
    }),
    defineField({
      name: "lampiran",
      title: "Lampiran Gambar",
      description: "Foto pendukung revisi. Berkas disimpan privat, bukan di Sanity.",
      type: "array",
      of: [
        {
          type: "object",
          name: "lampiranRevisi",
          fields: [
            defineField({ name: "kunci", title: "Kunci Berkas", type: "string", readOnly: true }),
            defineField({ name: "catatan", title: "Catatan", type: "text", rows: 2 }),
          ],
        },
      ],
    }),
  ],
  preview: {
    select: {
      title: "deskripsi",
      status: "status",
      nomor: "order.nomorPesanan",
    },
    prepare: ({ title, status, nomor }) => ({
      title,
      subtitle: [labelRevisi[status], nomor].filter(Boolean).join(" · "),
    }),
  },
});
