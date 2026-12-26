import { defineField, defineType } from "sanity";
import { labelStatus, labelStatusBayar } from "../../lib/admin-labels";
import { formatRupiah } from "../../lib/format";

export const orderType = defineType({
  name: "order",
  title: "Pesanan",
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
      name: "nomorPesanan",
      title: "Nomor Pesanan",
      type: "string",
      validation: (rule) => rule.required().min(3).max(30),
    }),
    defineField({
      name: "tanggalPesan",
      title: "Tanggal Pesan",
      type: "datetime",
      initialValue: () => new Date().toISOString(),
      validation: (rule) => rule.required(),
    }),
    // Tenggat admin menangani pesanan menurut pengaturan toko saat dibuat (bawaan
    // 48 jam). Kosong berarti tidak pernah dibatalkan otomatis (pesanan lama dan buatan admin).
    defineField({
      name: "batasTanganiAt",
      title: "Batas Ditangani",
      type: "datetime",
      readOnly: true,
    }),
    defineField({
      name: "ditanganiAt",
      title: "Pertama Ditangani Pada",
      type: "datetime",
      readOnly: true,
    }),
    defineField({
      name: "pengingatAt",
      title: "Admin Diingatkan Pada",
      type: "datetime",
      readOnly: true,
    }),
    defineField({
      name: "dibatalkanOtomatisAt",
      title: "Dibatalkan Otomatis Pada",
      type: "datetime",
      readOnly: true,
    }),
    defineField({
      name: "deadline",
      title: "Deadline",
      type: "date",
    }),
    defineField({
      name: "status",
      title: "Status",
      type: "string",
      options: {
        list: [
          { title: "Baru Masuk", value: "baru" },
          { title: "Dipotong", value: "dipotong" },
          { title: "Dijahit", value: "dijahit" },
          { title: "Finishing", value: "finishing" },
          { title: "Siap Diambil", value: "siap" },
          { title: "Selesai", value: "selesai" },
          { title: "Dibatalkan", value: "dibatalkan" },
        ],
      },
      initialValue: "baru",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "namaPemesan",
      title: "Nama Pemesan",
      type: "string",
      validation: (rule) => rule.required().min(2).max(80),
    }),
    defineField({
      name: "noWhatsapp",
      title: "Nomor WhatsApp",
      type: "string",
      validation: (rule) => rule.required().min(9).max(15),
    }),
    defineField({
      name: "pengambilan",
      title: "Pengambilan",
      type: "string",
      options: {
        list: [
          { title: "Ambil di tempat", value: "ambil" },
          { title: "Kirim ke alamat", value: "kirim" },
        ],
      },
      initialValue: "ambil",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "alamatKirim",
      title: "Alamat Kirim",
      type: "object",
      hidden: ({ document }) => document?.pengambilan !== "kirim",
      fields: [
        defineField({ name: "jalan", title: "Jalan dan nomor", type: "string" }),
        defineField({ name: "patokan", title: "Patokan", type: "string" }),
        defineField({ name: "kecamatan", title: "Kecamatan", type: "string" }),
        defineField({ name: "kota", title: "Kota/Kabupaten", type: "string" }),
        defineField({ name: "provinsi", title: "Provinsi", type: "string" }),
        defineField({ name: "kodePos", title: "Kode pos", type: "string" }),
      ],
    }),
    defineField({
      name: "alamatPenagihan",
      title: "Alamat Penagihan",
      type: "object",
      fields: [
        defineField({ name: "jalan", title: "Jalan dan nomor", type: "string" }),
        defineField({ name: "patokan", title: "Patokan", type: "string" }),
        defineField({ name: "kecamatan", title: "Kecamatan", type: "string" }),
        defineField({ name: "kota", title: "Kota/Kabupaten", type: "string" }),
        defineField({ name: "provinsi", title: "Provinsi", type: "string" }),
        defineField({ name: "kodePos", title: "Kode pos", type: "string" }),
      ],
    }),
    defineField({
      name: "rencanaBayar",
      title: "Rencana Bayar",
      type: "object",
      fields: [
        defineField({ name: "metode", title: "Cara bayar", type: "string" }),
        defineField({ name: "skema", title: "Skema", type: "string" }),
      ],
    }),
    defineField({
      name: "caraUkur",
      title: "Cara Menentukan Ukuran",
      type: "string",
      options: {
        list: [
          { title: "Ukuran standar", value: "standar" },
          { title: "Ukuran badan sendiri", value: "badan" },
          { title: "Diukur di tempat jahit", value: "ditempat" },
        ],
      },
    }),
    defineField({
      name: "jadwalUkur",
      title: "Jadwal Ukur di Tempat",
      type: "object",
      hidden: ({ document }) => document?.caraUkur !== "ditempat",
      fields: [
        defineField({ name: "tanggal", title: "Tanggal", type: "date" }),
        defineField({ name: "jam", title: "Jam", type: "string" }),
      ],
    }),
    defineField({
      name: "ongkir",
      title: "Ongkos Kirim",
      type: "number",
      initialValue: 0,
      validation: (rule) => rule.min(0),
    }),
    // Pembayaran baru dibuka setelah admin menetapkan harga final.
    defineField({
      name: "hargaDikonfirmasiAt",
      title: "Harga Final Ditetapkan Pada",
      type: "datetime",
      readOnly: true,
    }),
    defineField({
      name: "totalHarga",
      title: "Total Harga",
      type: "number",
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: "dpDiminta",
      title: "DP Diminta",
      type: "number",
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: "desain",
      title: "Desain Custom",
      description: "Terisi bila pelanggan memesan dengan desainnya sendiri.",
      type: "object",
      hidden: ({ document }) => !document?.desain,
      fields: [
        defineField({ name: "jenis", title: "Jenis", type: "string" }),
        defineField({ name: "untuk", title: "Untuk", type: "string" }),
        defineField({ name: "deskripsi", title: "Cerita Modelnya", type: "text" }),
        defineField({ name: "bahan", title: "Bahan", type: "string" }),
        defineField({ name: "anggaran", title: "Kisaran Anggaran", type: "string" }),
        defineField({ name: "dibutuhkan", title: "Dibutuhkan Tanggal", type: "date" }),
        defineField({
          name: "referensi",
          title: "Foto Referensi",
          description: "Fotonya dibuka lewat panel admin. Di sini hanya kunci berkasnya.",
          type: "array",
          of: [
            {
              type: "object",
              name: "lampiranRevisi",
              fields: [
                defineField({ name: "kunci", title: "Kunci Berkas", type: "string" }),
                defineField({ name: "catatan", title: "Catatan", type: "text", rows: 2 }),
              ],
            },
          ],
        }),
      ],
    }),
    defineField({
      name: "kesepakatanCustom",
      title: "Kesepakatan Custom",
      type: "text",
      rows: 4,
    }),
    // Status pembayaran mengikuti invoice (lib/invoice.ts). Disimpan di
    // pesanan agar admin/pelanggan melihat satu kebenaran yang sama.
    defineField({
      name: "statusPembayaran",
      title: "Status Pembayaran",
      type: "string",
      readOnly: true,
      options: {
        list: [
          { title: "Menunggu harga", value: "menunggu_harga" },
          { title: "Belum bayar", value: "belum_bayar" },
          { title: "DP belum tertutup", value: "kurang_dp" },
          { title: "DP terbayar", value: "dp_terbayar" },
          { title: "Lunas", value: "lunas" },
          { title: "Kelebihan bayar", value: "lebih" },
        ],
      },
      initialValue: "menunggu_harga",
    }),
    // Diubah setiap kali pembayaran dibuat agar dua permintaan bersamaan bentrok
    // di revisi dokumen. Bukan sumber data.
    defineField({
      name: "pembayaranTerakhir",
      title: "Pembayaran Terakhir",
      type: "string",
      readOnly: true,
      hidden: true,
    }),
    // Stok dipotong sekali, saat pesanan masuk tahap "Dipotong".
    defineField({
      name: "stokTerpotong",
      title: "Stok Sudah Dipotong",
      type: "boolean",
      readOnly: true,
      initialValue: false,
    }),
  ],
  preview: {
    select: {
      nomor: "nomorPesanan",
      nama: "namaPemesan",
      status: "status",
      bayar: "statusPembayaran",
      total: "totalHarga",
    },
    prepare: ({ nomor, nama, status, bayar, total }) => ({
      title: [nomor, nama].filter(Boolean).join(" · "),
      subtitle: [labelStatus[status], labelStatusBayar[bayar], total > 0 && formatRupiah(total)]
        .filter(Boolean)
        .join(" · "),
    }),
  },
});

export const orderItemType = defineType({
  name: "orderItem",
  title: "Detail Pesanan",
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
      name: "product",
      title: "Produk",
      type: "reference",
      to: [{ type: "product" }],
    }),
    defineField({
      name: "namaProdukSnapshot",
      title: "Nama Produk (Snapshot)",
      type: "string",
      validation: (rule) => rule.required().min(2).max(160),
    }),
    defineField({
      name: "jumlah",
      title: "Jumlah",
      type: "number",
      validation: (rule) => rule.required().positive().integer(),
    }),
    defineField({
      name: "hargaSatuan",
      title: "Harga Satuan",
      type: "number",
      validation: (rule) => rule.min(0),
    }),
    defineField({ name: "ukuran", title: "Ukuran", type: "string" }),
    defineField({ name: "warna", title: "Warna", type: "string" }),
    defineField({ name: "kategoriSnapshot", title: "Kategori (Snapshot)", type: "string" }),
    defineField({ name: "slugSnapshot", title: "Slug (Snapshot)", type: "string" }),
    defineField({
      name: "kelompokUkuranSnapshot",
      title: "Kelompok Ukuran (Snapshot)",
      type: "string",
      readOnly: true,
    }),
  ],
  preview: {
    select: {
      title: "namaProdukSnapshot",
      jumlah: "jumlah",
      ukuran: "ukuran",
      warna: "warna",
      nomor: "order.nomorPesanan",
    },
    prepare: ({ title, jumlah, ukuran, warna, nomor }) => ({
      title,
      subtitle: [nomor, warna, ukuran, jumlah && `${jumlah} potong`].filter(Boolean).join(" · "),
    }),
  },
});

export const orderMeasurementType = defineType({
  name: "orderMeasurement",
  title: "Ukuran Pesanan",
  type: "document",
  fields: [
    defineField({
      name: "orderItem",
      title: "Item Pesanan",
      type: "reference",
      to: [{ type: "orderItem" }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "namaUkuran",
      title: "Nama Ukuran",
      type: "string",
      validation: (rule) => rule.required().min(2).max(80),
    }),
    defineField({
      name: "nilaiSnapshot",
      title: "Nilai (Snapshot)",
      type: "number",
      validation: (rule) => rule.required().positive(),
    }),
    defineField({
      name: "satuan",
      title: "Satuan",
      type: "string",
      options: {
        list: [
          { title: "cm", value: "cm" },
          { title: "inci", value: "inci" },
        ],
      },
      initialValue: "cm",
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: {
      nama: "namaUkuran",
      nilai: "nilaiSnapshot",
      satuan: "satuan",
      nomor: "orderItem.order.nomorPesanan",
    },
    prepare: ({ nama, nilai, satuan, nomor }) => ({
      title: `${nama}: ${nilai ?? "-"} ${satuan ?? ""}`.trim(),
      subtitle: nomor,
    }),
  },
});
