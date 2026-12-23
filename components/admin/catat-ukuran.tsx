"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { barisLengkap, barisTampil, galatUkuran, keUkuran } from "@/components/pesanan/baris-ukuran";
import { EditorUkuran } from "@/components/pesanan/ukuran-badan";
import { Dialog } from "@/components/ui/dialog";
import { Pesan } from "@/components/ui/halaman";
import { Tombol } from "@/components/ui/tombol";
import { kirim, useAksi } from "@/lib/klien";
import type { Ukuran } from "@/lib/tipe";

export function CatatUkuran({
  orderId,
  awal,
  wajib,
}: {
  orderId: string;
  awal: Ukuran[];
  /** Titik ukur untuk pakaian di pesanan ini. */
  wajib: string[];
}) {
  const router = useRouter();
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const [buka, setBuka] = useState(false);
  // Ukuran lama di luar daftar wajib tetap tampil supaya tidak hilang saat disimpan.
  const titik = [...wajib, ...awal.map((u) => u.namaUkuran)];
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
            const tampil = barisTampil(baris, titik);
            const ukuran = keUkuran(tampil);
            // Penjahit boleh menyimpan sebagian; yang kurang ditampilkan di halaman pesanan.
            const salah = galatUkuran(tampil) ?? (ukuran.length === 0 ? "Isi minimal satu ukuran badan." : null);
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
          <EditorUkuran baris={baris} onUbah={setBaris} wajib={titik} />
          {galat && <Pesan nada="galat">{galat}</Pesan>}
          <Tombol type="submit" memuat={memuat}>
            Simpan ukuran
          </Tombol>
        </form>
      </Dialog>
    </>
  );
}
