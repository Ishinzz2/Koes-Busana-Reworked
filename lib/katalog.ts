import "server-only";
import { defineQuery } from "next-sanity";
import { sanityPublicClient } from "@/sanity/lib/server";
import { urlFor } from "@/sanity/lib/image";

import { ambilPengaturan } from "@/lib/pengaturan-server";
import {
  pilihanSaringan,
  produkSerupa,
  saringProduk,
  type PilihanSaringan,
  type ProdukSaring,
  type Saringan,
} from "@/lib/saringan";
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
  warna: string[];
  /** Gram per potong. */
  berat?: number | null;
  perawatan?: string | null;
  pengerjaan?: string | null;
  tersedia: boolean;
  kategori?: Kategori | null;
  foto: string[];
  video?: { url: string; teks?: string | null; durasiDetik?: number | null } | null;
};

type GambarDb = { asset?: { _ref: string } | null };
type ProdukDb = Omit<Produk, "foto" | "sizes" | "warna" | "tabelUkuran" | "kelompokUkuran"> & {
  warna?: string[] | null;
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

/** Warna utama busana di setiap foto desain di atas. */
const WARNA_FOTO: Record<number, string[]> = {
  1: ["Krem"],
  2: ["Cokelat"],
  3: ["Abu-abu"],
  4: ["Biru"],
  5: ["Hijau"],
  6: ["Cokelat"],
  7: ["Krem"],
};

/** Warna yang diisi admin. Produk yang masih memakai foto desain mengikuti fotonya. */
export const warnaProduk = (p: { slug: string; warna?: string[] | null; adaFoto: boolean }): string[] =>
  p.warna ?? (p.adaFoto ? [] : (WARNA_FOTO[FOTO_DESAIN[p.slug]] ?? []));

const kolomProduk = `
  _id, name, "slug": slug.current, description, price, sizes, images,
  tabelUkuran[]{ ukuran, "angka": coalesce(angka[]{namaUkuran, nilai}, []) },
  jenis, kelompokUkuran, bahan, warna, berat, perawatan, pengerjaan,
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
  const warna = warnaProduk({ ...p, adaFoto: foto.length > 0 });
  const nomor = FOTO_DESAIN[p.slug];
  if (foto.length === 0 && nomor) foto.push(`/img/produk-${nomor}.jpg`);
  const daftar = sizes ?? [];
  const kelompokUkuran = kelompokDari(p);
  return {
    ...p,
    warna,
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

const DIJUAL = `_type == "product" && defined(slug.current) && isAvailable != false`;

/** Data ringkas semua produk di sebuah kategori, sudah terurut, untuk disaring di server. */
async function ambilRingkasKatalog(
  kategori: string | null,
  cari: string | null,
  urut: KunciUrutan
): Promise<ProdukSaring[]> {
  // "*" adalah wildcard GROQ; dibuang agar masukan pengguna dicari apa adanya.
  const kata = cari?.replace(/[*\\]/g, " ").trim();
  // Urutan berasal dari daftar tetap di atas, bukan dari masukan pengguna.
  const data = await sanityPublicClient.fetch<
    (Omit<ProdukSaring, "warna" | "sizes"> & { warna: string[] | null; sizes: string[]; adaFoto: boolean | null })[]
  >(
    `*[${DIJUAL} && ($kategori == null || category->slug.current == $kategori)]
      | order(${URUTAN[urut].groq}) [0...1000] {
        "slug": slug.current, jenis, "kategori": category->slug.current, "sizes": coalesce(sizes, []), price,
        warna, "adaFoto": count(images[defined(asset)]) > 0, "cocok": $pola == null || name match $pola
      }`,
    { kategori, pola: kata ? `${kata}*` : null },
    opsi
  );
  return data.map(({ adaFoto, ...p }) => ({ ...p, warna: warnaProduk({ ...p, adaFoto: Boolean(adaFoto) }) }));
}

/** Satu halaman hasil saringan, beserta pilihan filter yang tersedia di kategorinya. */
export async function ambilHalamanKatalog(
  input: Saringan & { halaman: number; kategori: string | null; cari: string | null; urut: KunciUrutan }
): Promise<{ produk: Produk[]; total: number; jenisProduk: (string | null)[]; pilihan: PilihanSaringan }> {
  const semua = await ambilRingkasKatalog(input.kategori, input.cari, input.urut);
  const hasil = saringProduk(semua, input);
  const mulai = (input.halaman - 1) * PER_HALAMAN;
  return {
    produk: await ambilProdukBySlugs(hasil.slice(mulai, mulai + PER_HALAMAN).map((p) => p.slug)),
    total: hasil.length,
    jenisProduk: semua.map((p) => p.jenis),
    pilihan: pilihanSaringan(semua, input),
  };
}

/** Produk lain yang masih dijual dan mirip, untuk halaman detail. */
export async function ambilProdukSerupa(produk: Produk): Promise<Produk[]> {
  const semua = await ambilRingkasKatalog(null, null, "terbaru");
  // Produk yang sedang tidak dijual tidak ada di daftar, jadi datanya ditambahkan sebagai acuan.
  const acuan = {
    ...produk,
    jenis: produk.jenis ?? null,
    kategori: produk.kategori?.slug ?? null,
    price: produk.price ?? null,
    cocok: true,
  };
  return ambilProdukBySlugs(produkSerupa([acuan, ...semua], produk.slug));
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

/** Foto busana terbaru di setiap kategori, per slug. */
export const fotoKategori = (kategori: Kategori[], produk: Produk[]): Record<string, string | undefined> =>
  Object.fromEntries(
    kategori.map(({ slug }) => [slug, produk.find((p) => p.kategori?.slug === slug && p.foto[0])?.foto[0]])
  );

export async function ambilProduk(slug: string): Promise<Produk | null> {
  const data = await sanityPublicClient.fetch<ProdukDb | null>(
    `*[_type == "product" && slug.current == $slug][0] {${kolomProduk}}`,
    { slug },
    opsi
  );
  return data ? (await bentukSemua([data]))[0] : null;
}

/** Produk menurut daftar slug, dalam urutan yang sama. */
export async function ambilProdukBySlugs(slugs: string[]): Promise<Produk[]> {
  if (slugs.length === 0) return [];
  const data = await sanityPublicClient.fetch<ProdukDb[]>(
    `*[_type == "product" && slug.current in $slugs] {${kolomProduk}}`,
    { slugs },
    opsi
  );
  const urutan = new Map(slugs.map((s, i) => [s, i]));
  return bentukSemua(data.sort((a, b) => urutan.get(a.slug)! - urutan.get(b.slug)!));
}
