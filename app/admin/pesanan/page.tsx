import type { Metadata } from "next";
import Link from "next/link";
import { TabelPesanan } from "@/components/admin/tabel-pesanan";
import { KepalaHalaman } from "@/components/ui/halaman";
import { JudulKartu, Kartu } from "@/components/ui/kartu";
import { BATAS_ADMIN, ambilDaftarPesanan } from "@/lib/admin-data";
import { sapuBatasWaktu } from "@/lib/batal-otomatis";
import { labelStatus } from "@/lib/admin-labels";
import { wajibAdmin } from "@/lib/guard";
import { STATUS_PESANAN, statusDikenal } from "@/lib/order-status";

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
      <nav aria-label="Saring status" className="mb-5 flex flex-wrap gap-2">
        {[null, ...STATUS_PESANAN].map((s) => (
          <Link
            key={s ?? "semua"}
            href={s ? `/admin/pesanan?status=${s}` : "/admin/pesanan"}
            aria-current={terpilih === s ? "true" : undefined}
            className="flex min-h-11 items-center rounded-tombol border border-line-strong bg-panel px-4 text-sm hover:border-ink aria-[current]:border-olive-deep aria-[current]:bg-olive-deep aria-[current]:font-semibold aria-[current]:text-paper"
          >
            {s ? labelStatus[s] : "Semua"}
          </Link>
        ))}
      </nav>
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
            : `Menampilkan ${BATAS_ADMIN} pesanan terbaru. Pakai saringan status untuk mencari yang lebih lama.`}
        </p>
      </Kartu>
    </>
  );
}
