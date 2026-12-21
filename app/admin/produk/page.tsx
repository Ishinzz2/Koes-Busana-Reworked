import type { Metadata } from "next";
import Link from "next/link";
import { Sel, Tabel } from "@/components/admin/tabel";
import { KepalaHalaman } from "@/components/ui/halaman";
import { Kartu } from "@/components/ui/kartu";
import { Lencana } from "@/components/ui/lencana";
import { formatRupiah } from "@/lib/format";
import { wajibAdmin } from "@/lib/guard";
import { ambilProdukAdmin } from "@/lib/produk-admin";

export const metadata: Metadata = { title: "Produk" };

export default async function ProdukAdmin() {
  await wajibAdmin();
  const produk = await ambilProdukAdmin();
  return (
    <>
      <KepalaHalaman judul="Produk">
        Ubah harga, pilihan ukuran beserta angkanya, dan bahan yang dipakai tiap produk.
      </KepalaHalaman>
      <Kartu>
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
                  <Link
                    href={`/admin/produk/${p._id}`}
                    aria-label={`Ubah ${p.nama}`}
                    className="-my-2 inline-flex min-h-9 items-center font-semibold underline"
                  >
                    Ubah
                  </Link>
                </Sel>
              </tr>
            ))}
          </Tabel>
        )}
      </Kartu>
    </>
  );
}
