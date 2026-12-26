import type { Metadata } from "next";
import Link from "next/link";
import { Sel, Tabel } from "@/components/admin/tabel";
import { KeteranganStudio, TautanStudio, TombolStudio } from "@/components/admin/tombol-studio";
import { KepalaHalaman } from "@/components/ui/halaman";
import { JudulKartu, Kartu } from "@/components/ui/kartu";
import { Lencana } from "@/components/ui/lencana";
import { formatRupiah } from "@/lib/format";
import { wajibAdmin } from "@/lib/guard";
import { ambilKategoriAdmin, ambilProdukAdmin } from "@/lib/produk-admin";
import { tautanBuatStudio, tautanEditStudio } from "@/lib/studio";

export const metadata: Metadata = { title: "Produk" };

export default async function ProdukAdmin() {
  await wajibAdmin();
  const [produk, kategori] = await Promise.all([ambilProdukAdmin(), ambilKategoriAdmin()]);
  return (
    <>
      <KepalaHalaman
        judul="Produk"
        aksi={
          <TombolStudio href={tautanBuatStudio("product")} utama>
            Tambah produk
          </TombolStudio>
        }
      >
        Harga, ukuran, dan status semua produk. Buka satu produk untuk melihat detail dan mengatur bahannya.
      </KepalaHalaman>
      <KeteranganStudio />
      <Kartu>
        <JudulKartu>Daftar produk</JudulKartu>
        {produk.length === 0 ? (
          <p className="text-sm text-muted">Belum ada produk.</p>
        ) : (
          <Tabel kepala={["Produk", "Harga", "Ukuran", "Bahan", "Status", ""]}>
            {produk.map((p) => (
              <tr key={p._id}>
                <Sel>
                  <span className="font-semibold">{p.nama}</span>
                  <span className="block text-muted">{p.kategori ?? "Tanpa kategori"}</span>
                </Sel>
                <Sel>{p.harga ? formatRupiah(p.harga) : "Konsultasi"}</Sel>
                <Sel>{p.sizes.join(", ") || "-"}</Sel>
                <Sel>
                  {p.jumlahBahan > 0 ? `${p.jumlahBahan} bahan` : <span className="text-clay-deep">Belum diisi</span>}
                </Sel>
                <Sel>
                  <Lencana nada={p.tersedia ? "sage" : "bata"}>{p.tersedia ? "Dijual" : "Tidak dijual"}</Lencana>
                </Sel>
                <Sel>
                  <span className="flex gap-4">
                    <Link
                      href={`/admin/produk/${p._id}`}
                      aria-label={`Lihat ${p.nama}`}
                      className="-my-2 inline-flex min-h-9 items-center font-semibold underline"
                    >
                      Lihat
                    </Link>
                    <TautanStudio href={tautanEditStudio("product", p._id)} label={`Edit ${p.nama}`} />
                  </span>
                </Sel>
              </tr>
            ))}
          </Tabel>
        )}
      </Kartu>
      <Kartu className="mt-5">
        <JudulKartu
          aksi={
            <TautanStudio href={tautanBuatStudio("category")} label="Tambah kategori">
              Tambah kategori
            </TautanStudio>
          }
        >
          Kategori
        </JudulKartu>
        <Tabel kepala={["Kategori", "Deskripsi", "Produk", ""]}>
          {kategori.map((k) => (
            <tr key={k._id}>
              <Sel className="font-semibold">{k.judul}</Sel>
              <Sel className="text-muted">{k.deskripsi || "-"}</Sel>
              <Sel>{k.jumlahProduk}</Sel>
              <Sel>
                <TautanStudio href={tautanEditStudio("category", k._id)} label={`Edit kategori ${k.judul}`} />
              </Sel>
            </tr>
          ))}
        </Tabel>
      </Kartu>
    </>
  );
}
