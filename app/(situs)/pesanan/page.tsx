import type { Metadata } from "next";
import { Suspense } from "react";
import { Pemesanan, type ProdukPesan } from "@/components/pesanan/pemesanan";
import { wajibMasuk } from "@/lib/guard";
import { bayarOnlineAktif } from "@/lib/midtrans";
import { ambilSemuaProduk } from "@/lib/katalog";
import { ambilProfilUkuran } from "@/lib/profil-ukuran";

export const metadata: Metadata = {
  title: "Pemesanan",
  description: "Pilih model, isi ukuran, lalu simpan pesanan jahit di Koes Busana.",
};

/**
 * Keranjang dan form pemesanan hanya untuk akun yang sudah masuk. Pilihan dari
 * halaman produk (query string) ikut dibawa lewat halaman masuk.
 */
export default async function HalamanPemesanan({ searchParams }: PageProps<"/pesanan">) {
  const query = new URLSearchParams();
  for (const [kunci, nilai] of Object.entries(await searchParams)) {
    for (const v of [nilai].flat()) if (typeof v === "string") query.append(kunci, v);
  }
  const user = await wajibMasuk(query.size > 0 ? `/pesanan?${query}` : "/pesanan");
  const semua = await ambilSemuaProduk();
  const produk: ProdukPesan[] = semua.map((p) => ({
    id: p._id,
    slug: p.slug,
    nama: p.name,
    kategori: p.kategori?.title ?? "",
    harga: p.price ?? null,
    ukuran: p.sizes,
    warna: p.warna,
    tabelUkuran: p.tabelUkuran,
    kelompok: p.kelompokUkuran,
    foto: p.foto[0] ?? null,
    pengerjaan: p.pengerjaan ?? null,
  }));
  const profil = await ambilProfilUkuran(user._id);

  return (
    <div className="wadah py-6 md:py-12">
      <Suspense>
        <Pemesanan
          produk={produk}
          pemesan={{ nama: user.name, noWhatsapp: user.noWhatsapp ?? "", alamat: user.alamat ?? null }}
          online={bayarOnlineAktif}
          profil={profil}
        />
      </Suspense>
    </div>
  );
}
