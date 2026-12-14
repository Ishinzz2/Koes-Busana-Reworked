import type { Metadata } from "next";
import Link from "next/link";
import { DaftarProfilUkuran } from "@/components/akun/profil-ukuran";
import { KepalaHalaman } from "@/components/ui/halaman";
import { wajibMasuk } from "@/lib/guard";
import { ambilProfilUkuran } from "@/lib/profil-ukuran";

export const metadata: Metadata = { title: "Profil ukuran" };

export default async function HalamanProfilUkuran() {
  const user = await wajibMasuk("/profil-ukuran");
  return (
    <div className="wadah py-6 md:py-12">
      <KepalaHalaman eyebrow="Akun" judul="Profil ukuran">
        Simpan ukuran badan agar tidak perlu diukur ulang saat memesan lagi.{" "}
        <Link href="/panduan-ukuran" className="font-semibold text-ink underline">
          Cara mengukur
        </Link>
      </KepalaHalaman>
      <DaftarProfilUkuran profil={await ambilProfilUkuran(user._id)} />
    </div>
  );
}
