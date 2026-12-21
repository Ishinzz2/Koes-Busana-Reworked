"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EditorUkuran, barisLengkap, galatUkuran, keUkuran } from "@/components/pesanan/ukuran-badan";
import { Dialog } from "@/components/ui/dialog";
import { Pesan } from "@/components/ui/halaman";
import { Tombol } from "@/components/ui/tombol";
import { kirim, useAksi } from "@/lib/klien";
import type { Ukuran } from "@/lib/tipe";

export function CatatUkuran({ orderId, awal }: { orderId: string; awal: Ukuran[] }) {
  const router = useRouter();
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const [buka, setBuka] = useState(false);
  const [baris, setBaris] = useState(() => barisLengkap(awal));

  return (
    <>
      <Tombol varian={awal.length > 0 ? "garis" : "utama"} onClick={() => setBuka(true)}>
        {awal.length > 0 ? "Ubah ukuran" : "Catat hasil ukur"}
      </Tombol>
      <Dialog buka={buka} onTutup={() => setBuka(false)} judul="Ukuran badan pelanggan">
        <form
          className="grid gap-5"
          onSubmit={async (e) => {
            e.preventDefault();
            const ukuran = keUkuran(baris);
            const salah = galatUkuran(baris) ?? (ukuran.length === 0 ? "Isi minimal satu ukuran badan." : null);
            if (salah) {
              setGalat(salah);
              return;
            }
            const beres = await jalankan(() => kirim(`/api/pesanan/${orderId}/ukuran`, { ukuran }, "PUT"));
            if (!beres) return;
            setBuka(false);
            router.refresh();
          }}
        >
          <EditorUkuran baris={baris} onUbah={setBaris} />
          {galat && <Pesan nada="galat">{galat}</Pesan>}
          <Tombol type="submit" memuat={memuat}>
            Simpan ukuran
          </Tombol>
        </form>
      </Dialog>
    </>
  );
}
