"use client";

import Link from "next/link";
import { useState } from "react";
import { Pesan } from "@/components/ui/halaman";
import { Isian } from "@/components/ui/isian";
import { IsianSandi } from "@/components/ui/isian-sandi";
import { Tombol } from "@/components/ui/tombol";
import { kirim, muatPenuh, useAksi } from "@/lib/klien";

export function FormDaftar({ lanjut }: { lanjut: string }) {
  const { memuat, galat, jalankan } = useAksi();
  const [isi, setIsi] = useState({ name: "", email: "", noWhatsapp: "", password: "" });
  const atur = (kunci: keyof typeof isi) => ({
    required: true,
    value: isi[kunci],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setIsi({ ...isi, [kunci]: e.target.value }),
  });

  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        jalankan(async () => {
          await kirim("/api/auth/register", isi);
          await muatPenuh(lanjut);
        });
      }}
    >
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      <Isian label="Nama lengkap" autoComplete="name" minLength={2} maxLength={80} {...atur("name")} />
      <Isian
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="nama@email.com"
        {...atur("email")}
      />
      <Isian
        label="Nomor WhatsApp"
        type="tel"
        autoComplete="tel"
        placeholder="0812 3456 7890"
        bantuan="Dipakai untuk membahas detail pesanan."
        {...atur("noWhatsapp")}
      />
      <IsianSandi
        label="Kata sandi"
        autoComplete="new-password"
        minLength={8}
        bantuan="Minimal 8 karakter."
        {...atur("password")}
      />
      <p className="text-sm text-muted">
        Dengan mendaftar, kamu menyetujui{" "}
        <Link href="/syarat" className="underline">
          Syarat dan Ketentuan
        </Link>{" "}
        serta{" "}
        <Link href="/privasi" className="underline">
          Kebijakan Privasi
        </Link>{" "}
        Koes Busana.
      </p>
      <Tombol type="submit" memuat={memuat}>
        Daftar
      </Tombol>
      <p className="text-sm text-muted">
        Sudah punya akun?{" "}
        <Link
          href={`/masuk?lanjut=${encodeURIComponent(lanjut)}`}
          className="font-semibold text-ink underline"
        >
          Masuk
        </Link>
      </p>
    </form>
  );
}
