"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Pesan } from "@/components/ui/halaman";
import { Area, Pilihan } from "@/components/ui/isian";
import { Tombol } from "@/components/ui/tombol";
import { labelStatus } from "@/lib/admin-labels";
import { GalatKlien, kirim, useAksi } from "@/lib/klien";

export function FormStatus({ orderId, pilihan }: { orderId: string; pilihan: string[] }) {
  const router = useRouter();
  const { memuat, galat, jalankan } = useAksi();
  const [buka, setBuka] = useState(false);
  const [status, setStatus] = useState(pilihan[0]);
  const [catatan, setCatatan] = useState("");
  const [stokKurang, setStokKurang] = useState(false);
  const batal = status === "dibatalkan";

  const simpan = (paksaStok: boolean) =>
    jalankan(async () => {
      setStokKurang(false);
      try {
        await kirim(`/api/pesanan/${orderId}/status`, { status, catatan, paksaStok });
      } catch (g) {
        if (g instanceof GalatKlien && g.data.stokKurang) setStokKurang(true);
        throw g;
      }
      setBuka(false);
      setCatatan("");
      router.refresh();
    });

  function tampilkan() {
    setStatus(pilihan[0]);
    setStokKurang(false);
    setBuka(true);
  }

  return (
    <>
      <Tombol onClick={tampilkan}>Ubah status</Tombol>
      <Dialog buka={buka} onTutup={() => setBuka(false)} judul="Ubah status pesanan">
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            simpan(false);
          }}
        >
          <Pilihan
            label="Status baru"
            bantuan={
              batal
                ? "Pembatalan tidak bisa diurungkan. Kembalikan uang yang sudah masuk, lalu catat di halaman ini."
                : "Pelanggan mendapat kabar lewat email."
            }
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setStokKurang(false);
            }}
          >
            {pilihan.map((s) => (
              <option key={s} value={s}>
                {labelStatus[s]}
              </option>
            ))}
          </Pilihan>
          <Area
            label={batal ? "Alasan pembatalan" : "Catatan (opsional)"}
            bantuan="Terlihat oleh pelanggan."
            required={batal}
            maxLength={500}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
          />
          {galat && <Pesan nada="galat">{galat}</Pesan>}
          {stokKurang ? (
            <Tombol varian="bahaya" memuat={memuat} onClick={() => simpan(true)}>
              Lanjutkan walau stok kurang
            </Tombol>
          ) : (
            <Tombol type="submit" varian={batal ? "bahaya" : "utama"} memuat={memuat}>
              {batal ? "Batalkan pesanan" : "Simpan status"}
            </Tombol>
          )}
        </form>
      </Dialog>
    </>
  );
}
