import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormMasuk } from "@/components/akun/form-masuk";
import { PanelAuth } from "@/components/akun/panel-auth";
import { getSessionUser } from "@/lib/auth";
import { tujuanAman } from "@/lib/lanjut";

export const metadata: Metadata = { title: "Masuk" };

export default async function HalamanMasuk({ searchParams }: PageProps<"/masuk">) {
  const lanjut = tujuanAman((await searchParams).lanjut);
  if (await getSessionUser()) redirect(lanjut);

  return (
    <PanelAuth
      judul="Masuk ke akun"
      pengantar="Masuk untuk menyimpan pesanan, memantau status jahitan, dan mengelola profil ukuran."
      sisi={{
        judul: "Jahitan yang diukur, bukan ditebak.",
        teks: "Katalog dan jahit custom untuk kebutuhan sehari-hari, seragam, dan acara, dari penjahit di Ciledug, Kota Tangerang.",
        poin: [
          "Ukuran tersimpan per pemakai, siap dipakai ulang.",
          "Status produksi terlihat: dipotong, dijahit, finishing, siap.",
          "Riwayat pesanan dan pembayaran dalam satu tempat.",
        ],
      }}
    >
      <FormMasuk lanjut={lanjut} />
    </PanelAuth>
  );
}
