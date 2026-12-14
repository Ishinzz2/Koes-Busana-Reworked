import type { Metadata } from "next";
import { FormResetSandi } from "@/components/akun/form-sandi";
import { PanelAuth } from "@/components/akun/panel-auth";
import { Pesan } from "@/components/ui/halaman";
import { TombolTautan } from "@/components/ui/tombol";

export const metadata: Metadata = { title: "Kata sandi baru", referrer: "no-referrer" };

export default async function HalamanResetSandi({ searchParams }: PageProps<"/reset-sandi">) {
  const { token } = await searchParams;
  return (
    <PanelAuth
      judul="Kata sandi baru"
      pengantar="Buat kata sandi baru untuk akunmu."
      sisi={{
        judul: "Semua perangkat akan dikeluarkan.",
        teks: "Siapa pun yang masuk dengan kata sandi lama harus masuk ulang.",
        poin: [
          "Pakai kata sandi yang tidak dipakai di situs lain.",
          "Riwayat pesanan dan profil ukuran tetap tersimpan.",
        ],
      }}
    >
      {typeof token === "string" && token ? (
        <FormResetSandi token={token} />
      ) : (
        <div className="grid gap-5">
          <Pesan nada="galat" judul="Tautan tidak lengkap">
            Buka tautan langsung dari email, atau minta tautan baru.
          </Pesan>
          <TombolTautan href="/lupa-sandi">Minta tautan baru</TombolTautan>
        </div>
      )}
    </PanelAuth>
  );
}
