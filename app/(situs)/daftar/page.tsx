import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormDaftar } from "@/components/akun/form-daftar";
import { PanelAuth } from "@/components/akun/panel-auth";
import { getSessionUser } from "@/lib/auth";
import { tujuanAman } from "@/lib/lanjut";

export const metadata: Metadata = { title: "Buat akun" };

export default async function HalamanDaftar({ searchParams }: PageProps<"/daftar">) {
  const lanjut = tujuanAman((await searchParams).lanjut);
  if (await getSessionUser()) redirect(lanjut);

  return (
    <PanelAuth
      judul="Buat akun"
      pengantar="Satu akun untuk pesanan, wishlist, dan profil ukuran."
      sisi={{
        judul: "Dari ukuran ke jahitan, tercatat.",
        teks: "Isi ukuran sekali, lalu pakai lagi untuk pesanan berikutnya.",
        poin: [
          "Simpan ukuran untuk diri sendiri, anak, atau pasangan.",
          "Simpan model favorit ke wishlist.",
          "Harga final dan DP terlihat jelas sebelum kain dipotong.",
        ],
      }}
    >
      <FormDaftar lanjut={lanjut} />
    </PanelAuth>
  );
}
