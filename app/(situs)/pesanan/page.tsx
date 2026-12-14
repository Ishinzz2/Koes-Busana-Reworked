import type { Metadata } from "next";
import { Suspense } from "react";
import { Pemesanan, type ProdukPesan } from "@/components/pesanan/pemesanan";
import { getSessionUser } from "@/lib/auth";
import { ambilSemuaProduk } from "@/lib/katalog";
import { ambilProfilUkuran } from "@/lib/profil-ukuran";

export const metadata: Metadata = {
  title: "Pemesanan",
  description: "Pilih model, isi ukuran, lalu simpan pesanan jahit di Koes Busana.",
};

export default async function HalamanPemesanan() {
  const [semua, user] = await Promise.all([ambilSemuaProduk(), getSessionUser()]);
  const produk: ProdukPesan[] = semua.map((p) => ({
    id: p._id,
    slug: p.slug,
    nama: p.name,
    kategori: p.kategori?.title ?? "",
    harga: p.price ?? null,
    ukuran: p.sizes,
    foto: p.foto[0] ?? null,
    pengerjaan: p.pengerjaan ?? null,
  }));
  const profil = user ? await ambilProfilUkuran(user._id) : [];

  return (
    <div className="wadah py-6 md:py-12">
      <Suspense>
        <Pemesanan
          produk={produk}
          pemesan={user ? { nama: user.name, noWhatsapp: user.noWhatsapp ?? "" } : null}
          profil={profil}
        />
      </Suspense>
    </div>
  );
}
