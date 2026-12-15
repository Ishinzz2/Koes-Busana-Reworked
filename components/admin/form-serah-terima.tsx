"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pesan } from "@/components/ui/halaman";
import { Isian } from "@/components/ui/isian";
import { PilihanKartu } from "@/components/ui/pilihan-kartu";
import { Tombol } from "@/components/ui/tombol";
import { kirim, useAksi } from "@/lib/klien";

export function FormSerahTerima({ orderId, awal }: { orderId: string; awal: "ambil" | "kirim" }) {
  const router = useRouter();
  const { memuat, galat, jalankan } = useAksi();
  const [metode, setMetode] = useState(awal);
  const [kurir, setKurir] = useState("");
  const [nomorResi, setNomorResi] = useState("");

  return (
    <form
      className="grid gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const beres = await jalankan(() =>
          kirim(`/api/pesanan/${orderId}/serah-terima`, { metode, kurir, nomorResi })
        );
        if (beres) router.refresh();
      }}
    >
      <PilihanKartu
        label="Cara serah terima"
        nilai={metode}
        onUbah={setMetode}
        pilihan={[
          { nilai: "ambil", judul: "Diambil di toko" },
          { nilai: "kirim", judul: "Dikirim ekspedisi", teks: "Wajib mengisi kurir dan nomor resi." },
        ]}
      />
      {metode === "kirim" && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Isian
            label="Kurir"
            required
            minLength={2}
            maxLength={60}
            placeholder="Misalnya JNE"
            value={kurir}
            onChange={(e) => setKurir(e.target.value)}
          />
          <Isian
            label="Nomor resi"
            required
            minLength={3}
            maxLength={60}
            value={nomorResi}
            onChange={(e) => setNomorResi(e.target.value)}
          />
        </div>
      )}
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      <div>
        <Tombol type="submit" memuat={memuat}>
          Selesaikan pesanan
        </Tombol>
      </div>
    </form>
  );
}
