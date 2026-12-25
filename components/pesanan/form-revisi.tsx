"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Pesan } from "@/components/ui/halaman";
import { Area } from "@/components/ui/isian";
import { Tombol, TombolLuar } from "@/components/ui/tombol";
import { MAKS_GAMBAR_REVISI } from "@/lib/bukti";
import { kirim, useAksi } from "@/lib/klien";
import { usePengaturan } from "@/components/situs/pengaturan";
import { waLink } from "@/lib/site";
import { PilihGambar, useGambar } from "./unggah-gambar";

export function FormRevisi({ orderId, nomorPesanan }: { orderId: string; nomorPesanan: string }) {
  const { whatsapp } = usePengaturan();
  const router = useRouter();
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const [buka, setBuka] = useState(false);
  const [deskripsi, setDeskripsi] = useState("");
  const unggahan = useGambar(setGalat);
  const { gambar } = unggahan;

  const pesanWa = [
    `Halo Koes Busana, saya ingin mengajukan revisi untuk pesanan ${nomorPesanan}.`,
    deskripsi.trim() && `\n${deskripsi.trim()}`,
    gambar.length > 0 &&
      `\nSaya lampirkan ${gambar.length} foto di chat ini:` +
        gambar.map((g, i) => `\n${i + 1}. ${g.catatan.trim() || "(tanpa catatan)"}`).join(""),
  ]
    .filter(Boolean)
    .join("\n");

  function kirimRevisi(e: React.FormEvent) {
    e.preventDefault();
    if (unggahan.terlaluBesar()) return;
    jalankan(async () => {
      let isi: FormData | { deskripsi: string } = { deskripsi };
      if (gambar.length > 0) {
        const form = new FormData();
        form.set("deskripsi", deskripsi);
        unggahan.isiForm(form);
        isi = form;
      }
      await kirim(`/api/pesanan/${orderId}/revisi`, isi);
      unggahan.kosongkan();
      setDeskripsi("");
      setBuka(false);
      router.refresh();
    });
  }

  return (
    <>
      <Tombol varian="garis" onClick={() => setBuka(true)}>
        Ajukan revisi
      </Tombol>
      <Dialog buka={buka} onTutup={() => setBuka(false)} judul="Ajukan revisi">
        <form className="grid gap-5" onSubmit={kirimRevisi}>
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

          <fieldset className="grid gap-3">
            <legend className="mb-1 text-sm font-semibold">
              Foto pendukung <span className="font-normal text-muted">(opsional, maksimal {MAKS_GAMBAR_REVISI})</span>
            </legend>
            <PilihGambar unggahan={unggahan} contohCatatan="Misalnya bagian yang dilingkari terlalu sempit" />
          </fieldset>

          {galat && <Pesan nada="galat">{galat}</Pesan>}
          <div className="grid gap-2 sm:grid-cols-2">
            <Tombol type="submit" memuat={memuat}>
              Kirim revisi
            </Tombol>
            {whatsapp && (
              <TombolLuar href={waLink(whatsapp, pesanWa)} varian="garis">
                Ajukan lewat WhatsApp
              </TombolLuar>
            )}
          </div>
          {whatsapp && gambar.length > 0 && (
            <p className="-mt-2 text-xs text-muted">
              Lewat WhatsApp, foto perlu dilampirkan lagi di chat. Catatan tiap foto sudah ikut di pesan.
            </p>
          )}
        </form>
      </Dialog>
    </>
  );
}
