"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pesan } from "@/components/ui/halaman";
import { Isian } from "@/components/ui/isian";
import { Baris } from "@/components/ui/kartu";
import { Tombol } from "@/components/ui/tombol";
import { kirim, useAksi } from "@/lib/klien";

export function DataDiri({
  nama,
  email,
  noWhatsapp,
  tampilWa,
  terverifikasi,
}: {
  nama: string;
  email: string;
  noWhatsapp: string;
  tampilWa: string;
  terverifikasi: boolean;
}) {
  const router = useRouter();
  const { memuat, galat, jalankan } = useAksi();
  const [ubah, setUbah] = useState(false);
  const [isi, setIsi] = useState({ name: nama, noWhatsapp });
  const [info, setInfo] = useState<string | null>(null);

  if (ubah) {
    return (
      <form
        className="grid gap-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await jalankan(() => kirim("/api/akun", isi, "PATCH"))) {
            setUbah(false);
            setInfo("Profil tersimpan.");
            router.refresh();
          }
        }}
      >
        {galat && <Pesan nada="galat">{galat}</Pesan>}
        <Isian
          label="Nama lengkap"
          autoComplete="name"
          required
          minLength={2}
          maxLength={80}
          value={isi.name}
          onChange={(e) => setIsi({ ...isi, name: e.target.value })}
        />
        <Isian
          label="Nomor WhatsApp"
          type="tel"
          autoComplete="tel"
          required
          value={isi.noWhatsapp}
          onChange={(e) => setIsi({ ...isi, noWhatsapp: e.target.value })}
        />
        <div className="flex gap-2">
          <Tombol type="submit" memuat={memuat}>
            Simpan
          </Tombol>
          <Tombol varian="polos" onClick={() => setUbah(false)}>
            Batal
          </Tombol>
        </div>
      </form>
    );
  }

  return (
    <div className="grid gap-4">
      <dl>
        <Baris label="Nama lengkap">{nama}</Baris>
        <Baris label="Email">{email}</Baris>
        <Baris label="Nomor WhatsApp">{tampilWa || "Belum diisi"}</Baris>
      </dl>
      {!terverifikasi && (
        <Pesan judul="Email belum diverifikasi">
          Verifikasi agar kabar harga dan status pesanan pasti sampai.{" "}
          <button
            type="button"
            className="min-h-8 font-semibold underline"
            disabled={memuat}
            onClick={async () => {
              setInfo(null);
              await jalankan(async () => {
                const { terkirim } = await kirim<{ terkirim?: boolean }>("/api/auth/resend-verification");
                setInfo(
                  terkirim === false
                    ? "Email sedang terkendala. Tautannya kami kirim begitu pulih."
                    : "Tautan verifikasi dikirim. Periksa kotak masuk dan folder spam."
                );
              });
            }}
          >
            Kirim ulang tautan
          </button>
        </Pesan>
      )}
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      {info && <Pesan nada="sukses">{info}</Pesan>}
      <div>
        <Tombol varian="garis" onClick={() => setUbah(true)}>
          Ubah profil
        </Tombol>
      </div>
    </div>
  );
}
