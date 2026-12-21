"use client";

import { hapusDraf } from "@/components/pesanan/draf";
import { Tombol } from "@/components/ui/tombol";
import { kirim, muatPenuh, useAksi } from "@/lib/klien";

export function TombolKeluar() {
  const { memuat, galat, jalankan } = useAksi();
  return (
    <>
      <Tombol
        varian="garis"
        memuat={memuat}
        onClick={() =>
          jalankan(async () => {
            await kirim("/api/auth/logout");
            // Draf berisi nama, nomor WhatsApp, dan alamat: jangan tertinggal di perangkat bersama.
            hapusDraf();
            await muatPenuh("/");
          })
        }
      >
        Keluar
      </Tombol>
      {galat && (
        <p role="alert" className="text-sm text-clay-deep">
          {galat}
        </p>
      )}
    </>
  );
}
