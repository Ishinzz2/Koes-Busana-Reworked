import "server-only";
import { idPrivat } from "@/sanity/lib/privat";
import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi } from "@/lib/api";
import { warnaProduk } from "@/lib/katalog";
import { rujuk } from "@/lib/kunci";
import { ambilPengaturan } from "@/lib/pengaturan-server";
import { kelompokDari, tabelUkuranProduk, type BarisTabelUkuran, type KelompokUkuran } from "@/lib/ukuran";

export type BahanProduk = { materialId: string; jumlah: number };

export type IsianProduk = {
  nama: string;
  deskripsi: string;
  /** Null berarti harga konsultasi. */
  harga: number | null;
  kategoriId: string | null;
  jenis: string;
  kelompokUkuran: KelompokUkuran;
  bahan: string;
  warna: string[];
  /** Gram per potong; null bila belum ditimbang. */
  berat: number | null;
  perawatan: string;
  pengerjaan: string;
  tersedia: boolean;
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
  adaFoto: boolean;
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
      "harga": price, "kategoriId": category._ref, "kategoriSlug": category->slug.current,
      "jenis": coalesce(jenis, ""), kelompokUkuran, "bahan": coalesce(bahan, ""),
      berat, "perawatan": coalesce(perawatan, ""),
      "pengerjaan": coalesce(pengerjaan, ""), "tersedia": isAvailable != false,
      "sizes": coalesce(sizes, []), tabelUkuran, warna, "adaFoto": count(images[defined(asset)]) > 0,
      "kebutuhan": *[_type == "materialRequirement" && product._ref == ^._id]{
        "materialId": material._ref, "jumlah": kebutuhanPerUnit
      }
    }`,
    { id }
  );
  if (!p) return null;
  const { sizes, kategoriSlug, _id, slug, tabelUkuran, warna, adaFoto, ...isian } = p;
  const kelompokUkuran = kelompokDari(p);
  const { angkaDasar } = await ambilPengaturan();
  return {
    _id,
    slug,
    isian: {
      ...isian,
      warna: warnaProduk({ slug, warna, adaFoto: Boolean(adaFoto) }),
      kelompokUkuran,
      tabelUkuran: tabelUkuranProduk({ sizes, kategoriSlug, kelompokUkuran, tabelUkuran }, angkaDasar),
    },
  };
}

export async function ambilPilihanKategori(): Promise<{ _id: string; title: string }[]> {
  return sanityServerClient.fetch(
    `*[_type == "category" && ${BUKAN_DRAF}] | order(coalesce(urutan, 99) asc, title asc){ _id, title }`
  );
}

/** Simpan detail produk dan resep bahannya sekaligus. Pesanan lama tidak ikut berubah. */
export async function simpanProduk(id: string, isi: IsianProduk): Promise<{ slug: string }> {
  const [produk, bahan, lama, kategori] = await Promise.all([
    sanityServerClient.fetch<{ slug: string } | null>(
      `*[_type == "product" && _id == $id][0]{ "slug": slug.current }`,
      { id }
    ),
    sanityServerClient.fetch<{ _id: string; satuan: string }[]>(
      `*[_type == "material" && _id in $ids]{ _id, satuan }`,
      { ids: isi.kebutuhan.map((k) => k.materialId) }
    ),
    sanityServerClient.fetch<string[]>(
      `*[_type == "materialRequirement" && product._ref == $id]._id`,
      { id }
    ),
    isi.kategoriId
      ? sanityServerClient.fetch<string | null>(`*[_type == "category" && _id == $id][0]._id`, {
          id: isi.kategoriId,
        })
      : null,
  ]);
  if (!produk) throw new GalatApi(404, "Produk tidak ditemukan");
  if (isi.kategoriId && !kategori) throw new GalatApi(400, "Kategori tidak ditemukan");

  const tx = sanityServerClient.transaction();
  tx.patch(id, (p) =>
    p
      .set({
        name: isi.nama,
        description: isi.deskripsi,
        jenis: isi.jenis,
        kelompokUkuran: isi.kelompokUkuran,
        bahan: isi.bahan,
        warna: isi.warna,
        perawatan: isi.perawatan,
        pengerjaan: isi.pengerjaan,
        isAvailable: isi.tersedia,
        sizes: isi.tabelUkuran.map((b) => b.ukuran),
        tabelUkuran: isi.tabelUkuran.map((b, i) => ({
          _key: `ukuran-${i}`,
          _type: "barisUkuran",
          ukuran: b.ukuran,
          angka: b.angka.map((a, j) => ({ _key: `angka-${j}`, _type: "angkaUkuran", ...a })),
        })),
        ...(isi.harga === null ? {} : { price: isi.harga }),
        ...(isi.berat === null ? {} : { berat: isi.berat }),
        ...(isi.kategoriId ? { category: rujuk(isi.kategoriId) } : {}),
      })
      .unset([
        ...(isi.harga === null ? ["price"] : []),
        ...(isi.berat === null ? ["berat"] : []),
        ...(isi.kategoriId ? [] : ["category"]),
      ])
  );
  for (const idLama of lama) tx.delete(idLama);
  for (const k of isi.kebutuhan) {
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
  return produk;
}
