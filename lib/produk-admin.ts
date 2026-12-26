import "server-only";
import { idPrivat } from "@/sanity/lib/privat";
import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi } from "@/lib/api";
import { warnaProduk } from "@/lib/katalog";
import { rujuk } from "@/lib/kunci";
import { ambilPengaturan } from "@/lib/pengaturan-server";
import { kelompokDari, tabelUkuranProduk, type BarisTabelUkuran, type KelompokUkuran } from "@/lib/ukuran";

export type BahanProduk = { materialId: string; jumlah: number };

/** Detail produk untuk dilihat admin. Pengeditannya lewat Studio, kecuali `kebutuhan`. */
export type IsianProduk = {
  nama: string;
  deskripsi: string;
  /** Null berarti harga konsultasi. */
  harga: number | null;
  kategori: string | null;
  jenis: string;
  kelompokUkuran: KelompokUkuran;
  bahan: string;
  warna: string[];
  /** Gram per potong; null bila belum ditimbang. */
  berat: number | null;
  perawatan: string;
  pengerjaan: string;
  tersedia: boolean;
  /** Foto yang diunggah; kosong berarti katalog memakai foto bawaan. */
  foto: string[];
  adaVideo: boolean;
  tabelUkuran: BarisTabelUkuran[];
  kebutuhan: BahanProduk[];
};

export type RingkasProduk = {
  _id: string;
  nama: string;
  slug: string;
  harga: number | null;
  kategori: string | null;
  sizes: string[];
  tersedia: boolean;
  jumlahBahan: number;
};

const BUKAN_DRAF = `!(_id in path("drafts.**"))`;

export async function ambilProdukAdmin(): Promise<RingkasProduk[]> {
  return sanityServerClient.fetch<RingkasProduk[]>(
    `*[_type == "product" && defined(slug.current) && ${BUKAN_DRAF}] | order(name asc) [0...500] {
      _id, "nama": name, "slug": slug.current, "harga": price, "kategori": category->title,
      "sizes": coalesce(sizes, []), "tersedia": isAvailable != false,
      "jumlahBahan": count(*[_type == "materialRequirement" && product._ref == ^._id])
    }`
  );
}

type DetailDb = Omit<IsianProduk, "tabelUkuran" | "kelompokUkuran" | "warna"> & {
  warna: string[] | null;
  kelompokUkuran: string | null;
  _id: string;
  slug: string;
  sizes: string[];
  kategoriSlug: string | null;
  tabelUkuran: BarisTabelUkuran[] | null;
};

export async function ambilDetailProduk(id: string) {
  const p = await sanityServerClient.fetch<DetailDb | null>(
    `*[_type == "product" && _id == $id][0]{
      _id, "slug": slug.current, "nama": name, "deskripsi": coalesce(description, ""),
      "harga": price, "kategori": category->title, "kategoriSlug": category->slug.current,
      "jenis": coalesce(jenis, ""), kelompokUkuran, "bahan": coalesce(bahan, ""),
      berat, "perawatan": coalesce(perawatan, ""),
      "pengerjaan": coalesce(pengerjaan, ""), "tersedia": isAvailable != false,
      "sizes": coalesce(sizes, []), tabelUkuran, warna, "foto": coalesce(images[defined(asset)].asset->url, []), "adaVideo": defined(video.berkas.asset),
      "kebutuhan": *[_type == "materialRequirement" && product._ref == ^._id]{
        "materialId": material._ref, "jumlah": kebutuhanPerUnit
      }
    }`,
    { id }
  );
  if (!p) return null;
  const { sizes, kategoriSlug, _id, slug, tabelUkuran, warna, ...isian } = p;
  const kelompokUkuran = kelompokDari(p);
  const { angkaDasar } = await ambilPengaturan();
  return {
    _id,
    slug,
    isian: {
      ...isian,
      warna: warnaProduk({ slug, warna, adaFoto: isian.foto.length > 0 }),
      kelompokUkuran,
      tabelUkuran: tabelUkuranProduk({ sizes, kategoriSlug, kelompokUkuran, tabelUkuran }, angkaDasar),
    },
  };
}

export type RingkasKategori = {
  _id: string;
  judul: string;
  deskripsi: string | null;
  jumlahProduk: number;
};

export async function ambilKategoriAdmin(): Promise<RingkasKategori[]> {
  return sanityServerClient.fetch<RingkasKategori[]>(
    `*[_type == "category" && ${BUKAN_DRAF}] | order(coalesce(urutan, 99) asc, title asc) {
      _id, "judul": title, "deskripsi": description,
      "jumlahProduk": count(*[_type == "product" && category._ref == ^._id && ${BUKAN_DRAF}])
    }`
  );
}

/** Ganti daftar bahan per potong sebuah produk. Pesanan lama tidak ikut berubah. */
export async function simpanResep(id: string, kebutuhan: BahanProduk[]): Promise<void> {
  const [produk, bahan, lama] = await Promise.all([
    sanityServerClient.fetch<string | null>(`*[_type == "product" && _id == $id][0]._id`, { id }),
    sanityServerClient.fetch<{ _id: string; satuan: string }[]>(
      `*[_type == "material" && _id in $ids]{ _id, satuan }`,
      { ids: kebutuhan.map((k) => k.materialId) }
    ),
    sanityServerClient.fetch<string[]>(`*[_type == "materialRequirement" && product._ref == $id]._id`, { id }),
  ]);
  if (!produk) throw new GalatApi(404, "Produk tidak ditemukan");

  const tx = sanityServerClient.transaction();
  for (const idLama of lama) tx.delete(idLama);
  for (const k of kebutuhan) {
    const b = bahan.find((x) => x._id === k.materialId);
    if (!b) throw new GalatApi(400, "Ada bahan yang tidak ditemukan. Muat ulang halaman.");
    tx.create({
      _id: idPrivat("materialRequirement"),
      _type: "materialRequirement",
      product: rujuk(id),
      material: rujuk(b._id),
      kebutuhanPerUnit: k.jumlah,
      satuan: b.satuan,
    });
  }
  await tx.commit();
}
