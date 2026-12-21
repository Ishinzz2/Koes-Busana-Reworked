import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { FormProdukAdmin } from "@/components/admin/form-produk";
import { TombolTautan } from "@/components/ui/tombol";
import { ambilInventaris } from "@/lib/admin-data";
import { wajibAdmin } from "@/lib/guard";
import { ambilDetailProduk, ambilPilihanKategori } from "@/lib/produk-admin";

export const metadata: Metadata = { title: "Ubah produk" };

export default async function UbahProduk({ params }: PageProps<"/admin/produk/[productId]">) {
  await wajibAdmin();
  const { productId } = await params;
  const [produk, kategori, { bahan }] = await Promise.all([
    ambilDetailProduk(decodeURIComponent(productId)),
    ambilPilihanKategori(),
    ambilInventaris(),
  ]);
  if (!produk) notFound();

  return (
    <>
      <Link
        href="/admin/produk"
        className="mb-4 -ml-1 inline-flex min-h-11 items-center gap-1 text-sm text-muted hover:text-ink"
      >
        <ChevronLeft aria-hidden className="size-4" /> Kembali ke daftar produk
      </Link>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h1 className="judul-1">{produk.isian.nama}</h1>
        <TombolTautan href={`/katalog/${produk.slug}`} varian="garis">
          Lihat di katalog
        </TombolTautan>
      </header>
      <FormProdukAdmin id={produk._id} awal={produk.isian} kategori={kategori} bahan={bahan} />
    </>
  );
}
