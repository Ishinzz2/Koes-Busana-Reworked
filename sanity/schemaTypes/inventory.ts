import { defineField, defineType } from "sanity";
import { labelMutasi } from "../../lib/admin-labels";

export const materialType = defineType({
  name: "material",
  title: "Bahan",
  type: "document",
  fields: [
    defineField({
      name: "nama",
      title: "Nama Bahan",
      type: "string",
      validation: (rule) => rule.required().min(2).max(120),
    }),
    defineField({
      name: "warna",
      title: "Warna",
      type: "string",
      validation: (rule) => rule.required().min(2).max(80),
    }),
    defineField({
      name: "satuan",
      title: "Satuan",
      type: "string",
      description: "Misalnya meter, buah, lembar, roll, atau satuan lain sesuai bahan.",
      initialValue: "meter",
      validation: (rule) => rule.required().min(1).max(30),
    }),
    defineField({
      name: "stokSaatIni",
      title: "Stok Saat Ini",
      type: "number",
      initialValue: 0,
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: "batasMinimum",
      title: "Batas Minimum Stok",
      type: "number",
      initialValue: 0,
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: "hargaPerSatuan",
      title: "Harga Beli per Satuan (Rp)",
      description: "Dipakai laporan penjualan untuk menghitung biaya bahan.",
      type: "number",
      initialValue: 0,
      validation: (rule) => rule.min(0),
    }),
  ],
  preview: {
    select: {
      nama: "nama",
      warna: "warna",
      stok: "stokSaatIni",
      batas: "batasMinimum",
      satuan: "satuan",
    },
    prepare: ({ nama, warna, stok, batas, satuan }) => ({
      title: [nama, warna].filter(Boolean).join(" "),
      subtitle: `Stok ${stok ?? 0} ${satuan ?? ""}${(stok ?? 0) <= (batas ?? 0) ? " · menipis" : ""}`,
    }),
  },
});

export const materialRequirementType = defineType({
  name: "materialRequirement",
  title: "Kebutuhan Bahan Produk",
  type: "document",
  fields: [
    defineField({
      name: "product",
      title: "Produk",
      type: "reference",
      to: [{ type: "product" }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "material",
      title: "Bahan",
      type: "reference",
      to: [{ type: "material" }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "kebutuhanPerUnit",
      title: "Kebutuhan per Unit",
      type: "number",
      validation: (rule) => rule.required().positive(),
    }),
    defineField({
      name: "satuan",
      title: "Satuan",
      type: "string",
      validation: (rule) => rule.required().min(2).max(20),
    }),
  ],
  preview: {
    select: {
      title: "product.name",
      subtitle: "material.nama",
    },
  },
});

export const stockMutationType = defineType({
  name: "stockMutation",
  title: "Mutasi Stok",
  type: "document",
  fields: [
    defineField({
      name: "material",
      title: "Bahan",
      type: "reference",
      to: [{ type: "material" }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "order",
      title: "Pesanan",
      type: "reference",
      to: [{ type: "order" }],
    }),
    defineField({
      name: "jenis",
      title: "Jenis Mutasi",
      type: "string",
      options: {
        list: [
          { title: "Masuk", value: "masuk" },
          { title: "Pemakaian", value: "pemakaian" },
          { title: "Koreksi", value: "koreksi" },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "jumlah",
      title: "Jumlah",
      type: "number",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "catatan",
      title: "Catatan",
      type: "text",
      rows: 3,
    }),
    defineField({
      name: "createdAt",
      title: "Dibuat Pada",
      type: "datetime",
      initialValue: () => new Date().toISOString(),
    }),
  ],
  preview: {
    select: {
      jenis: "jenis",
      jumlah: "jumlah",
      nama: "material.nama",
      satuan: "material.satuan",
    },
    prepare: ({ jenis, jumlah, nama, satuan }) => ({
      title: nama ?? "Bahan",
      subtitle: `${labelMutasi[jenis] ?? jenis} · ${jumlah ?? 0} ${satuan ?? ""}`,
    }),
  },
});

export const handoverType = defineType({
  name: "handover",
  title: "Serah Terima",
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
      name: "metode",
      title: "Metode Serah Terima",
      type: "string",
      options: {
        list: [
          { title: "Kirim", value: "kirim" },
          { title: "Ambil di Tempat", value: "ambil" },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "kurir",
      title: "Kurir",
      type: "string",
    }),
    defineField({
      name: "nomorResi",
      title: "Nomor Resi",
      type: "string",
    }),
    defineField({
      name: "tanggalSerah",
      title: "Tanggal Serah Terima",
      type: "datetime",
    }),
  ],
  preview: {
    select: {
      title: "metode",
      subtitle: "order.nomorPesanan",
    },
  },
});
