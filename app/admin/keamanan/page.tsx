import type { Metadata } from "next";
import { Pengaturan2fa } from "@/components/admin/pengaturan-2fa";
import { KepalaHalaman } from "@/components/ui/halaman";
import { JudulKartu, Kartu } from "@/components/ui/kartu";
import { wajibAdmin } from "@/lib/guard";

export const metadata: Metadata = { title: "Keamanan" };

export default async function KeamananAdmin() {
  const user = await wajibAdmin();
  return (
    <>
      <KepalaHalaman judul="Keamanan">Lindungi panel yang memuat data pelanggan dan uang.</KepalaHalaman>
      <Kartu className="max-w-xl">
        <JudulKartu>Verifikasi dua langkah</JudulKartu>
        <Pengaturan2fa aktif={user.twoFactorEnabled === true} />
      </Kartu>
    </>
  );
}
