import { defineField, defineType } from "sanity";

export const userType = defineType({
  name: "user",
  title: "Pengguna",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Nama lengkap",
      type: "string",
      validation: (rule) => rule.required().min(2).max(120),
    }),
    defineField({
      name: "email",
      title: "Email",
      type: "string",
      validation: (rule) => rule.required().email(),
    }),
    defineField({
      name: "noWhatsapp",
      title: "Nomor WhatsApp",
      type: "string",
      validation: (rule) => rule.required().min(10).max(20),
    }),
    defineField({
      name: "alamat",
      title: "Alamat Lengkap",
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
      name: "role",
      title: "Peran",
      type: "string",
      options: {
        list: [
          { title: "Pelanggan", value: "customer" },
          { title: "Admin", value: "admin" },
        ],
      },
      initialValue: "customer",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "tokenVersion",
      title: "Versi Token Sesi",
      type: "number",
      initialValue: 0,
      readOnly: true,
      description:
        "Dinaikkan saat logout / ganti kata sandi. Token lama otomatis tidak berlaku.",
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: "twoFactorEnabled",
      title: "2FA aktif",
      type: "boolean",
      initialValue: false,
      description: "Wajib kode TOTP saat login bila aktif (khusus admin).",
    }),
    defineField({
      name: "totpSecretSementara",
      title: "Rahasia 2FA Belum Aktif",
      type: "string",
      hidden: true,
    }),
    defineField({
      name: "totpSecret",
      title: "Secret TOTP",
      type: "string",
      hidden: true,
      description: "Base32, hanya diisi lewat endpoint aktivasi 2FA.",
    }),
    defineField({ name: "totpLangkah", title: "Kode 2FA Terakhir", type: "number", hidden: true }),
    defineField({
      name: "emailVerified",
      title: "Email terverifikasi",
      type: "boolean",
      initialValue: false,
      readOnly: true,
      description:
        "Diisi otomatis oleh endpoint verifikasi email. Login tidak diblokir,",
    }),
    defineField({
      name: "emailVerifiedAt",
      title: "Email diverifikasi pada",
      type: "datetime",
      readOnly: true,
    }),
    defineField({
      name: "passwordHash",
      title: "Hash kata sandi",
      type: "string",
      hidden: true,
    }),
  ],
  preview: {
    select: {
      title: "name",
      subtitle: "email",
    },
  },
});
