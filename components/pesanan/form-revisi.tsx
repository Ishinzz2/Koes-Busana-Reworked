"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Pesan } from "@/components/ui/halaman";
import { Area } from "@/components/ui/isian";
import { Tombol } from "@/components/ui/tombol";
import { kirim, useAksi } from "@/lib/klien";

export function FormRevisi({ orderId }: { orderId: string }) {
  const router = useRouter();
  const { memuat, galat, jalankan } = useAksi();
  const [buka, setBuka] = useState(false);
  const [deskripsi, setDeskripsi] = useState("");

  return (
    <>
      <Tombol varian="garis" onClick={() => setBuka(true)}>
        Ajukan revisi
      </Tombol>
      <Dialog buka={buka} onTutup={() => setBuka(false)} judul="Ajukan revisi">
        <form
          className="grid gap-5"
          onSubmit={async (e) => {
            e.preventDefault();
            const beres = await jalankan(() => kirim(`/api/pesanan/${orderId}/revisi`, { deskripsi }));
            if (!beres) return;
            setBuka(false);
            setDeskripsi("");
            router.refresh();
          }}
        >
          <Area
            label="Apa yang perlu diubah?"
            bantuan="Sebutkan produk dan ukurannya. Kami mengabari bila ada perubahan biaya."
            placeholder="Misalnya lengan kemeja dipendekkan 2 cm"
            minLength={5}
            maxLength={1000}
            required
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
          />
          {galat && <Pesan nada="galat">{galat}</Pesan>}
          <Tombol type="submit" memuat={memuat}>
            Kirim revisi
          </Tombol>
        </form>
      </Dialog>
    </>
  );
}
