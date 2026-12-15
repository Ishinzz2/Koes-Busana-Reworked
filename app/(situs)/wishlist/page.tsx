import type { Metadata } from "next";
import { KisiProduk } from "@/components/situs/kartu-produk";
import { KepalaBagian } from "@/components/situs/bagian";
import { KepalaHalaman, Kosong, Remah } from "@/components/ui/halaman";
import { TombolTautan } from "@/components/ui/tombol";
import { getSessionUser } from "@/lib/auth";
import { ambilProdukBySlugs, ambilSemuaProduk } from "@/lib/katalog";
import { ambilSlugWishlist } from "@/lib/wishlist";

export const metadata: Metadata = { title: "Wishlist" };

export default async function HalamanWishlist() {
  const user = await getSessionUser();
  const slugs = user ? await ambilSlugWishlist(user._id) : [];
  const produk = await ambilProdukBySlugs(slugs);
  // Yang terakhir disimpan tampil lebih dulu.
  produk.sort((a, b) => slugs.indexOf(b.slug) - slugs.indexOf(a.slug));
  const saran = produk.length === 0 ? (await ambilSemuaProduk()).slice(0, 4) : [];

  return (
    <div className="wadah py-6 md:py-12">
      <Remah jejak={[{ label: "Beranda", href: "/" }, { label: "Wishlist" }]} />
      <KepalaHalaman judul="Daftar keinginan">
        {produk.length > 0
          ? `${produk.length} model yang kamu simpan. Hapus kapan saja lewat ikon hati, atau lanjutkan ke pemesanan.`
          : "Model yang kamu simpan tersimpan di akun, jadi tetap ada saat kamu berpindah perangkat."}
      </KepalaHalaman>
      {produk.length > 0 ? (
        <KisiProduk produk={produk} utama={4} />
      ) : (
        <>
          <Kosong
            judul="Belum ada model tersimpan"
            aksi={
              <>
                <TombolTautan href="/katalog">Jelajahi katalog</TombolTautan>
                {!user && (
                  <TombolTautan href="/masuk?lanjut=/wishlist" varian="garis">
                    Masuk
                  </TombolTautan>
                )}
              </>
            }
          >
            Tekan ikon hati pada kartu produk untuk menyimpannya di sini sebelum memesan.
          </Kosong>
          <div className="mt-12">
            <KepalaBagian eyebrow="Katalog" judul="Koleksi terbaru" href="/katalog" />
            <KisiProduk produk={saran} />
          </div>
        </>
      )}
    </div>
  );
}
