import type { Metadata } from "next";
import { FormPengaturan } from "@/components/admin/form-pengaturan";
import { KepalaHalaman } from "@/components/ui/halaman";
import { wajibAdmin } from "@/lib/guard";
import { ambilIsianPengaturan } from "@/lib/pengaturan-server";

export const metadata: Metadata = { title: "Pengaturan toko" };

export default async function PengaturanAdmin() {
  await wajibAdmin();
  return (
    <>
      <KepalaHalaman judul="Pengaturan toko">
        Berlaku untuk pesanan dan pembayaran baru. Yang sudah berjalan memakai aturan saat dibuat.
      </KepalaHalaman>
      <FormPengaturan awal={await ambilIsianPengaturan()} />
    </>
  );
}
