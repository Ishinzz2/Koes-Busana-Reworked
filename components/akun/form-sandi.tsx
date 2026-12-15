"use client";

import { useState } from "react";
import { Pesan } from "@/components/ui/halaman";
import { Isian } from "@/components/ui/isian";
import { IsianSandi } from "@/components/ui/isian-sandi";
import { Tombol, TombolTautan } from "@/components/ui/tombol";
import { kirim, useAksi } from "@/lib/klien";

export function FormLupaSandi() {
  const { memuat, galat, jalankan } = useAksi();
  const [email, setEmail] = useState("");
  const [terkirim, setTerkirim] = useState(false);

  if (terkirim) {
    return (
      <Pesan nada="sukses" judul="Periksa kotak masukmu">
        Bila {email} terdaftar, tautan untuk membuat kata sandi baru sudah dikirim. Tautan berlaku 60
        menit dan hanya bisa dipakai sekali.
      </Pesan>
    );
  }
  return (
    <form
      className="grid gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await jalankan(() => kirim("/api/auth/forgot-password", { email }))) setTerkirim(true);
      }}
    >
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      <Isian
        label="Email akun"
        type="email"
        autoComplete="email"
        placeholder="nama@email.com"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Tombol type="submit" memuat={memuat}>
        Kirim tautan
      </Tombol>
    </form>
  );
}

export function FormResetSandi({ token }: { token: string }) {
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const [password, setPassword] = useState("");
  const [ulang, setUlang] = useState("");
  const [selesai, setSelesai] = useState(false);

  if (selesai) {
    return (
      <div className="grid gap-5">
        <Pesan nada="sukses" judul="Kata sandi baru tersimpan">
          Semua perangkat sudah dikeluarkan. Masuk lagi dengan kata sandi baru. Pesanan dan profil
          ukuranmu tetap ada.
        </Pesan>
        <TombolTautan href="/masuk">Masuk</TombolTautan>
      </div>
    );
  }
  return (
    <form
      className="grid gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (password !== ulang) {
          setGalat("Kedua kata sandi belum sama. Periksa kembali sebelum menyimpan.");
          return;
        }
        if (await jalankan(() => kirim("/api/auth/reset-password", { token, password }))) {
          setSelesai(true);
        }
      }}
    >
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      <IsianSandi
        label="Kata sandi baru"
        autoComplete="new-password"
        minLength={8}
        bantuan="Minimal 8 karakter."
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <IsianSandi
        label="Ulangi kata sandi"
        autoComplete="new-password"
        required
        value={ulang}
        onChange={(e) => setUlang(e.target.value)}
      />
      <Tombol type="submit" memuat={memuat}>
        Simpan kata sandi
      </Tombol>
    </form>
  );
}
