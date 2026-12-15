import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SimulasiBayar } from "@/components/pesanan/simulasi-bayar";
import { KepalaHalaman } from "@/components/ui/halaman";
import { Baris, Kartu } from "@/components/ui/kartu";
import { labelMetode } from "@/lib/admin-labels";
import { formatRupiah } from "@/lib/format";
import { wajibMasuk } from "@/lib/guard";
import { simulasiBayar } from "@/lib/midtrans";
import { ambilPembayaran } from "@/lib/payments";

export const metadata: Metadata = { title: "Simulasi pembayaran" };

/** Pengganti halaman Midtrans di mode lokal. Tidak pernah ada di produksi. */
export default async function HalamanSimulasi({
  params,
}: PageProps<"/simulasi-bayar/[paymentId]">) {
  if (!simulasiBayar) notFound();
  const { paymentId } = await params;
  const user = await wajibMasuk("/pesanan-saya");
  const p = await ambilPembayaran(paymentId);
  if (!p || p.userId !== user._id) notFound();
  if (p.statusVerifikasi !== "pending") redirect(`/pesanan-saya/${p.nomorPesanan}`);

  return (
    <div className="wadah max-w-xl py-8 md:py-16">
      <KepalaHalaman eyebrow="Mode lokal" judul="Simulasi pembayaran">
        Di situs sungguhan, halaman ini digantikan halaman bayar Midtrans. Tidak ada uang yang berpindah.
      </KepalaHalaman>
      <Kartu className="mb-5">
        <dl>
          <Baris label="Pesanan">{p.nomorPesanan}</Baris>
          <Baris label="Cara bayar">{labelMetode[p.metode]}</Baris>
          <Baris label="Jumlah" besar>
            {formatRupiah(p.jumlah)}
          </Baris>
        </dl>
      </Kartu>
      <SimulasiBayar paymentId={paymentId} />
    </div>
  );
}
