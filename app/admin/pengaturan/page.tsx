import type { Metadata } from "next";
import { FormPengaturan } from "@/components/admin/form-pengaturan";
import { TautanStudio } from "@/components/admin/tombol-studio";
import { KepalaHalaman } from "@/components/ui/halaman";
import { Baris, JudulKartu, Kartu } from "@/components/ui/kartu";
import { ambilLatarBeranda } from "@/lib/beranda";
import { wajibAdmin } from "@/lib/guard";
import { ambilIsianPengaturan } from "@/lib/pengaturan-server";
import { ID_BERANDA, tautanEditStudio } from "@/lib/studio";

export const metadata: Metadata = { title: "Pengaturan toko" };

export default async function PengaturanAdmin() {
  await wajibAdmin();
  const [isian, latar] = await Promise.all([ambilIsianPengaturan(), ambilLatarBeranda()]);
  return (
    <>
      <KepalaHalaman judul="Pengaturan toko">
        Berlaku untuk pesanan dan pembayaran baru. Yang sudah berjalan memakai aturan saat dibuat.
      </KepalaHalaman>
      <Kartu className="mb-5">
        <JudulKartu
          aksi={
            <TautanStudio
              href={tautanEditStudio("beranda", ID_BERANDA)}
              label="Edit video dan gambar beranda"
            />
          }
        >
          Tampilan beranda
        </JudulKartu>
        <dl>
          <Baris label="Video latar">{latar.video ? "Terpasang" : "Belum ada, memakai gambar"}</Baris>
          <Baris label="Video untuk ponsel">
            {latar.videoPonsel ? "Terpasang" : latar.video ? "Mengikuti video latar" : "Belum ada"}
          </Baris>
          <Baris label="Gambar latar">{latar.gambar.startsWith("/") ? "Foto bawaan" : "Gambar sendiri"}</Baris>
        </dl>
      </Kartu>
      <FormPengaturan awal={isian} />
    </>
  );
}
