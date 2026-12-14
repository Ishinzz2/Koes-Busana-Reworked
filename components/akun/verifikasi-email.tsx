"use client";

import { useEffect, useRef, useState } from "react";
import { Pesan } from "@/components/ui/halaman";
import { TombolTautan } from "@/components/ui/tombol";
import { kirim } from "@/lib/klien";

export function VerifikasiEmail({ token }: { token: string }) {
  const [hasil, setHasil] = useState<"memeriksa" | "sukses" | string>("memeriksa");
  const sudah = useRef(false);

  useEffect(() => {
    // Token hanya bisa dipakai sekali; Strict Mode menjalankan efek dua kali.
    if (sudah.current) return;
    sudah.current = true;
    kirim("/api/auth/verify-email", { token }).then(
      () => setHasil("sukses"),
      (g: Error) => setHasil(g.message)
    );
  }, [token]);

  if (hasil === "memeriksa") return <Pesan>Memeriksa tautan…</Pesan>;
  if (hasil === "sukses") {
    return (
      <div className="grid gap-5">
        <Pesan nada="sukses" judul="Email berhasil diverifikasi">
          Kabar harga dan status pesanan akan dikirim ke email ini.
        </Pesan>
        <TombolTautan href="/akun">Buka akun saya</TombolTautan>
      </div>
    );
  }
  return (
    <div className="grid gap-5">
      <Pesan nada="galat" judul="Email belum terverifikasi">
        {hasil}. Minta tautan baru dari halaman akun.
      </Pesan>
      <TombolTautan href="/akun" varian="garis">
        Buka halaman akun
      </TombolTautan>
    </div>
  );
}
