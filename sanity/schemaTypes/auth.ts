import { defineField, defineType } from "sanity";

// Token sekali pakai untuk reset kata sandi & verifikasi email.
//
// Token MENTAH tidak pernah disimpan: yang masuk database hanya hash SHA-256
// (`tokenHash`) sehingga bocornya database tidak langsung memberi akses akun.
// `usedAt` menandai token sudah dipakai; `expiresAt` membatasi masa berlaku.
export const authTokenType = defineType({
  name: "authToken",
  title: "Token Autentikasi",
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
      name: "jenis",
      title: "Jenis",
      type: "string",
      options: {
        list: [
          { title: "Reset kata sandi", value: "reset_sandi" },
          { title: "Verifikasi email", value: "verifikasi_email" },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "tokenHash",
      title: "Hash Token (SHA-256)",
      type: "string",
      hidden: true,
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "expiresAt", title: "Kedaluwarsa", type: "datetime" }),
    defineField({ name: "usedAt", title: "Dipakai Pada", type: "datetime" }),
    defineField({ name: "createdAt", title: "Dibuat", type: "datetime" }),
  ],
  preview: {
    select: { title: "jenis", subtitle: "user.email" },
  },
});

// Outbox notifikasi transaksional.
//
// Setiap peristiwa penting (pesanan dibuat, pembayaran diverifikasi, status
// berubah, pesanan selesai) menulis satu dokumen di sini. Pengiriman nyata
// (WhatsApp/email) dijalankan oleh pekerja terpisah dari antrean ini, sehingga
// tidak ada notifikasi yang hilang bila provider sedang tidak tersedia.
export const notificationType = defineType({
  name: "notification",
  title: "Notifikasi (Outbox)",
  type: "document",
  fields: [
    defineField({
      name: "kanal",
      title: "Kanal",
      type: "string",
      options: {
        list: [
          { title: "Email", value: "email" },
          { title: "WhatsApp", value: "whatsapp" },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "tujuan", title: "Tujuan", type: "string" }),
    defineField({ name: "subjek", title: "Subjek", type: "string" }),
    defineField({ name: "isi", title: "Isi", type: "text", rows: 6 }),
    defineField({
      name: "status",
      title: "Status",
      type: "string",
      options: {
        list: [
          { title: "Menunggu", value: "pending" },
          { title: "Terkirim", value: "terkirim" },
          { title: "Gagal", value: "gagal" },
        ],
      },
      initialValue: "pending",
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "peristiwa", title: "Peristiwa", type: "string" }),
    defineField({
      name: "order",
      title: "Pesanan",
      type: "reference",
      to: [{ type: "order" }],
    }),
    defineField({ name: "percobaan", title: "Percobaan Kirim", type: "number", initialValue: 0 }),
    defineField({ name: "cobaLagiAt", title: "Dicoba Lagi Pada", type: "datetime" }),
    defineField({ name: "error", title: "Error Terakhir", type: "text", rows: 2 }),
    defineField({ name: "createdAt", title: "Dibuat", type: "datetime" }),
    defineField({ name: "sentAt", title: "Terkirim Pada", type: "datetime" }),
  ],
  preview: {
    select: { title: "peristiwa", subtitle: "tujuan" },
  },
});
