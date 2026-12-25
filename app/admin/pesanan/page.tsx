import type { Metadata } from "next";
import { SaringStatus } from "@/components/admin/saring-status";
import { TabelPesanan } from "@/components/admin/tabel-pesanan";
import { KepalaHalaman } from "@/components/ui/halaman";
import { JudulKartu, Kartu } from "@/components/ui/kartu";
import { BATAS_ADMIN, ambilDaftarPesanan } from "@/lib/admin-data";
import { sapuBatasWaktu } from "@/lib/batal-otomatis";
import { wajibAdmin } from "@/lib/guard";
import { statusDikenal } from "@/lib/order-status";

export const metadata: Metadata = { title: "Pesanan" };

export default async function PesananAdmin({ searchParams }: PageProps<"/admin/pesanan">) {
  await wajibAdmin();
  await sapuBatasWaktu();
  const { status } = await searchParams;
  const terpilih = typeof status === "string" && statusDikenal(status) ? status : null;
  const pesanan = await ambilDaftarPesanan(terpilih);

  return (
    <>
      <KepalaHalaman judul="Pesanan">
        Tetapkan harga dan perbarui status produksi agar pelanggan selalu tahu tahap pesanannya.
      </KepalaHalaman>
      <SaringStatus status={terpilih} />
      <Kartu>
        <JudulKartu>Daftar pesanan</JudulKartu>
        {pesanan.length > 0 ? (
          <TabelPesanan pesanan={pesanan} />
        ) : (
          <p className="text-sm text-muted">Tidak ada pesanan di bagian ini.</p>
        )}
        <p className="mt-5 text-sm text-muted">
          {pesanan.length < BATAS_ADMIN
            ? `${pesanan.length} pesanan.`
            : `Menampilkan ${BATAS_ADMIN} pesanan terbaru. Pakai pilihan status untuk mencari yang lebih lama.`}
        </p>
      </Kartu>
    </>
  );
}
