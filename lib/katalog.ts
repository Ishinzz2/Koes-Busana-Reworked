import "server-only";
import { defineQuery } from "next-sanity";
import { sanityPublicClient } from "@/sanity/lib/server";
import { urlFor } from "@/sanity/lib/image";
import { jenisDariSlug, penulisanJenis } from "@/lib/jenis";
import { ambilPengaturan } from "@/lib/pengaturan-server";
import { kelompokDari, tabelUkuranProduk, type BarisTabelUkuran, type AngkaDasar, type KelompokUkuran } from "@/lib/ukuran";

export type Kategori = { slug: string; title: string; description?: string | null };

export type Produk = {
  _id: string;
  name: string;
  slug: string;
  description?: string | null;
  price?: number | null;
  sizes: string[];
  /** Angka badan tiap ukuran, sudah digabung dengan angka bawaan. */
  tabelUkuran: BarisTabelUkuran[];
  /** Menentukan ukuran badan yang wajib diisi. */
  kelompokUkuran: KelompokUkuran;
  jenis?: string | null;
  bahan?: string | null;
  pengerjaan?: string | null;
  tersedia: boolean;
  kategori?: Kategori | null;
  foto: string[];
  video?: { url: string; teks?: string | null; durasiDetik?: number | null } | null;
};

type GambarDb = { asset?: { _ref: string } | null };
type ProdukDb = Omit<Produk, "foto" | "sizes" | "tabelUkuran" | "kelompokUkuran"> & {
  kelompokUkuran?: string | null;
  tabelUkuran?: BarisTabelUkuran[] | null;
  images?: GambarDb[] | null;
  sizes?: string[] | null;
};

// Foto dari file desain, dipakai selama produk belum punya foto di Sanity.
const FOTO_DESAIN: Record<string, number> = {
  "kemeja-linen-natural": 1,
  "kemeja-polos-katun": 4,
  "celana-chino-slim": 2,
  "setelan-formal": 7,
  "jaket-denim": 3,
  "celana-kulot": 6,
  "dress-sarimbit": 5,
  "seragam-sekolah-anak": 4,
  "celana-anak-kasual": 2,
  "seragam-kerja-kantor": 7,
  "seragam-pramuka": 3,
};

const kolomProduk = `
  _id, name, "slug": slug.current, description, price, sizes, images,
  tabelUkuran[]{ ukuran, "angka": coalesce(angka[]{namaUkuran, nilai}, []) },
  jenis, kelompokUkuran, bahan, pengerjaan,
  "tersedia": isAvailable != false,
  "kategori": category->{title, description, "slug": slug.current},
  "video": select(defined(video.berkas.asset) => {
    "url": video.berkas.asset->url,
    "teks": video.teks.asset->url,
    "durasiDetik": video.durasiDetik
  })
`;

function bentuk({ images, sizes, tabelUkuran, ...p }: ProdukDb, angkaDasar: AngkaDasar): Produk {
  const foto = (images ?? [])
    .filter((g) => g.asset)
    .map((g) => urlFor(g as { asset: { _ref: string } }).width(1200).auto("format").url());
  const nomor = FOTO_DESAIN[p.slug];
  if (foto.length === 0 && nomor) foto.push(`/img/produk-${nomor}.jpg`);
  const daftar = sizes ?? [];
  const kelompokUkuran = kelompokDari(p);
  return {
    ...p,
    sizes: daftar,
    kelompokUkuran,
    tabelUkuran: tabelUkuranProduk(
      { sizes: daftar, kelompokUkuran, kategoriSlug: p.kategori?.slug, tabelUkuran },
      angkaDasar
    ),
    foto,
  };
}

async function bentukSemua(data: ProdukDb[]): Promise<Produk[]> {
  const { angkaDasar } = await ambilPengaturan();
  return data.map((p) => bentuk(p, angkaDasar));
}

// Katalog berubah jarang. Cache 60 detik membuat editor cukup menunggu semenit.
const opsi = { next: { revalidate: 60 } };

const daftarKategoriQuery = defineQuery(`
  *[_type == "category" && defined(slug.current)] | order(coalesce(urutan, 99) asc, title asc) {
    title, description, "slug": slug.current
  }
`);

export async function ambilKategori(): Promise<Kategori[]> {
  return sanityPublicClient.fetch<Kategori[]>(daftarKategoriQuery, {}, opsi);
}

export const PER_HALAMAN = 12;

export const URUTAN = {
  terbaru: { label: "Terbaru", groq: "_createdAt desc" },
  termurah: { label: "Harga terendah", groq: "price asc" },
  termahal: { label: "Harga tertinggi", groq: "price desc" },
  nama: { label: "Nama A–Z", groq: "name asc" },
} as const;
export type KunciUrutan = keyof typeof URUTAN;

export async function ambilHalamanKatalog(input: {
  halaman: number;
  kategori: string | null;
  /** Slug jenis busana; yang tidak dikenal diabaikan. */
  jenis?: string | null;
  cari: string | null;
  urut: KunciUrutan;
}): Promise<{ produk: Produk[]; total: number }> {
  // "*" adalah wildcard GROQ; dibuang agar masukan pengguna dicari apa adanya.
  const kata = input.cari?.replace(/[*\\]/g, " ").trim();
  const saring = `_type == "product" && defined(slug.current) && isAvailable != false
    && ($kategori == null || category->slug.current == $kategori)
    && ($jenis == null || lower(jenis) in $jenis)
    && ($pola == null || name match $pola)`;
  const mulai = (input.halaman - 1) * PER_HALAMAN;
  const jenis = jenisDariSlug(input.jenis);
  const params = {
    kategori: input.kategori,
    jenis: jenis ? penulisanJenis(jenis) : null,
    pola: kata ? `${kata}*` : null,
  };

  // Urutan berasal dari daftar tetap di atas, bukan dari masukan pengguna.
  const [produk, total] = await Promise.all([
    sanityPublicClient.fetch<ProdukDb[]>(
      `*[${saring}] | order(${URUTAN[input.urut].groq}) [$mulai...$akhir] {${kolomProduk}}`,
      { ...params, mulai, akhir: mulai + PER_HALAMAN },
      opsi
    ),
    sanityPublicClient.fetch<number>(`count(*[${saring}])`, params, opsi),
  ]);
  return { produk: await bentukSemua(produk), total };
}

/** Jenis setiap produk yang tampil di sebuah kategori, untuk pilihan filter. */
export async function ambilJenisKategori(kategori: string | null): Promise<(string | null)[]> {
  return sanityPublicClient.fetch<(string | null)[]>(
    `*[_type == "product" && defined(slug.current) && isAvailable != false
      && ($kategori == null || category->slug.current == $kategori)].jenis`,
    { kategori },
    opsi
  );
}

/** Semua produk yang bisa dipesan, untuk langkah pertama pemesanan. */
export async function ambilSemuaProduk(): Promise<Produk[]> {
  const data = await sanityPublicClient.fetch<ProdukDb[]>(
    `*[_type == "product" && defined(slug.current) && isAvailable != false]
      | order(_createdAt desc) [0...200] {${kolomProduk}}`,
    {},
    opsi
  );
  return bentukSemua(data);
}

export async function ambilProduk(slug: string): Promise<Produk | null> {
  const data = await sanityPublicClient.fetch<ProdukDb | null>(
    `*[_type == "product" && slug.current == $slug][0] {${kolomProduk}}`,
    { slug },
    opsi
  );
  return data ? (await bentukSemua([data]))[0] : null;
}

export async function ambilProdukBySlugs(slugs: string[]): Promise<Produk[]> {
  if (slugs.length === 0) return [];
  const data = await sanityPublicClient.fetch<ProdukDb[]>(
    `*[_type == "product" && slug.current in $slugs] {${kolomProduk}}`,
    { slugs },
    opsi
  );
  return bentukSemua(data);
}
