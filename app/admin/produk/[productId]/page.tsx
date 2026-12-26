import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { FormResep } from "@/components/admin/form-resep";
import { KeteranganStudio, TautanStudio, TombolStudio } from "@/components/admin/tombol-studio";
import { TabelUkuran } from "@/components/pesanan/tabel-ukuran";
import { Baris, JudulKartu, Kartu } from "@/components/ui/kartu";
import { Lencana } from "@/components/ui/lencana";
import { TombolTautan } from "@/components/ui/tombol";
import { ambilInventaris } from "@/lib/admin-data";
import { formatRupiah } from "@/lib/format";
import { wajibAdmin } from "@/lib/guard";
import { ambilDetailProduk } from "@/lib/produk-admin";
import { tautanEditStudio } from "@/lib/studio";
import { labelKelompok } from "@/lib/ukuran";

export const metadata: Metadata = { title: "Detail produk" };

export default async function DetailProdukAdmin({ params }: PageProps<"/admin/produk/[productId]">) {
  await wajibAdmin();
  const { productId } = await params;
  const [produk, { bahan }] = await Promise.all([
    ambilDetailProduk(decodeURIComponent(productId)),
    ambilInventaris(),
  ]);
  if (!produk) notFound();
  const { _id: id, isian: p } = produk;
  const edit = (isian: string, nama: string) => (
    <TautanStudio href={tautanEditStudio("product", id, isian)} label={`Edit ${nama} ${p.nama}`} />
  );
  const umum: [string, string | null][] = [
    ["Harga", p.harga ? formatRupiah(p.harga) : "Konsultasi"],
    ["Kategori", p.kategori],
    ["Jenis busana", p.jenis],
    ["Bahan", p.bahan],
    ["Warna", p.warna.join(", ")],
    ["Berat", p.berat ? `${p.berat.toLocaleString("id-ID")} gram` : null],
    ["Cara merawat", p.perawatan],
    ["Estimasi pengerjaan", p.pengerjaan],
  ];

  return (
    <>
      <Link
        href="/admin/produk"
        className="mb-4 -ml-1 inline-flex min-h-11 items-center gap-1 text-sm text-muted hover:text-ink"
      >
        <ChevronLeft aria-hidden className="size-4" /> Kembali ke daftar produk
      </Link>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="judul-1">{p.nama}</h1>
          <Lencana nada={p.tersedia ? "sage" : "bata"}>{p.tersedia ? "Dijual" : "Tidak dijual"}</Lencana>
        </div>
        <div className="flex flex-wrap gap-3">
          <TombolTautan href={`/katalog/${produk.slug}`} varian="garis">
            Lihat di katalog
          </TombolTautan>
          <TombolStudio href={tautanEditStudio("product", id)} utama>
            Edit produk
          </TombolStudio>
        </div>
      </header>
      <KeteranganStudio />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Kartu>
          <JudulKartu aksi={edit("price", "harga dan data")}>Data produk</JudulKartu>
          <dl>
            {umum.map(([label, isi]) => (
              <Baris key={label} label={label}>
                {isi || <span className="font-normal text-muted">Belum diisi</span>}
              </Baris>
            ))}
          </dl>
        </Kartu>
        <div className="grid min-w-0 gap-5">
          <Kartu>
            <JudulKartu aksi={edit("images", "foto")}>Foto dan video</JudulKartu>
            {p.foto.length > 0 ? (
              <ul className="grid grid-cols-4 gap-3">
                {p.foto.map((f, i) => (
                  <li key={f} className="relative aspect-4/5 overflow-hidden rounded-kartu bg-beige-3">
                    <Image src={f} alt={`${p.nama}, foto ${i + 1}`} fill sizes="140px" className="object-cover" />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-clay-deep">Belum ada foto asli. Katalog memakai foto bawaan.</p>
            )}
            <p className="mt-3 text-sm text-muted">{p.adaVideo ? "Video sudah diunggah." : "Belum ada video."}</p>
          </Kartu>
          <Kartu>
            <JudulKartu aksi={edit("description", "deskripsi")}>Deskripsi</JudulKartu>
            <p className="text-sm whitespace-pre-line">
              {p.deskripsi || <span className="text-muted">Belum diisi.</span>}
            </p>
          </Kartu>
        </div>
      </div>
      <Kartu className="mt-5">
        <JudulKartu aksi={edit("tabelUkuran", "ukuran")}>Ukuran</JudulKartu>
        <p className="mb-3 text-sm text-muted">
          {labelKelompok[p.kelompokUkuran]}. Ukuran tanpa angka sendiri memakai angka dasar dari Pengaturan.
        </p>
        <TabelUkuran tabel={p.tabelUkuran} />
        {p.tabelUkuran.length === 0 && <p className="text-sm">Belum ada pilihan ukuran.</p>}
      </Kartu>
      <div className="mt-5">
        <FormResep id={id} awal={p.kebutuhan} bahan={bahan} />
      </div>
    </>
  );
}
