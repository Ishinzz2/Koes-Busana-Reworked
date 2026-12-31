import type { Metadata } from "next";
import { FormPengaturan } from "@/components/admin/form-pengaturan";
import { TautanStudio } from "@/components/admin/tombol-studio";
import { UjiEmail } from "@/components/admin/uji-email";
import { KepalaHalaman } from "@/components/ui/halaman";
import { Baris, JudulKartu, Kartu } from "@/components/ui/kartu";
import { ambilLatarBeranda } from "@/lib/beranda";
import { wajibAdmin } from "@/lib/guard";
import { ringkasanEmail } from "@/lib/outbox-kirim";
import { penyediaEmail } from "@/lib/pengirim-email";
import { ambilIsianPengaturan } from "@/lib/pengaturan-server";
import { ID_BERANDA, tautanEditStudio } from "@/lib/studio";

export const metadata: Metadata = { title: "Pengaturan toko" };

export default async function PengaturanAdmin() {
  await wajibAdmin();
  const [isian, latar, email] = await Promise.all([
    ambilIsianPengaturan(),
    ambilLatarBeranda(),
    ringkasanEmail(),
  ]);
  const emailSiap = penyediaEmail() !== null;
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
      <Kartu className="mb-5">
        <JudulKartu>Pengiriman email</JudulKartu>
        <dl>
          <Baris label="Status">{emailSiap ? "Aktif" : "Belum diatur, email menunggu di antrean"}</Baris>
          <Baris label="Terkirim (7 hari)">{email.terkirim}</Baris>
          <Baris label="Menunggu dikirim">{email.menunggu}</Baris>
          <Baris label="Gagal (7 hari)">{email.gagal}</Baris>
          {email.galat && <Baris label="Kendala terakhir">{email.galat}</Baris>}
        </dl>
        {emailSiap && <UjiEmail />}
      </Kartu>
      <FormPengaturan awal={isian} />
    </>
  );
}
