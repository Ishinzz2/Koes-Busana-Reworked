import type { KelompokUkuran } from "./ukuran";

// Daftar jenis busana untuk filter katalog dan pesanan custom. Modul murni: dipakai
// klien, server, Studio, dan tes. Tambah jenis baru cukup di sini.

export const PEMAKAI = ["pria", "wanita", "anak"] as const;
export type Pemakai = (typeof PEMAKAI)[number];
export const labelPemakai: Record<Pemakai, string> = { pria: "Pria", wanita: "Wanita", anak: "Anak" };

export type JenisBusana = {
  slug: string;
  /** Sama dengan isi kolom `jenis` di produk. */
  nama: string;
  /** Penulisan lain yang dianggap sama, huruf kecil. */
  lain?: string[];
  untuk: readonly Pemakai[];
  /** Menentukan ukuran badan yang dibutuhkan untuk pesanan custom. */
  kelompok: KelompokUkuran;
};

export const JENIS_BUSANA: JenisBusana[] = [
  { slug: "kemeja", nama: "Kemeja", untuk: PEMAKAI, kelompok: "atasan" },
  { slug: "kaos", nama: "Kaos", lain: ["t-shirt", "kaus"], untuk: PEMAKAI, kelompok: "atasan" },
  { slug: "polo", nama: "Polo", lain: ["kaos polo", "polo shirt"], untuk: ["pria", "anak"], kelompok: "atasan" },
  { slug: "blus", nama: "Blus", lain: ["blouse"], untuk: ["wanita"], kelompok: "atasan" },
  { slug: "tunik", nama: "Tunik", untuk: ["wanita"], kelompok: "atasan" },
  { slug: "batik", nama: "Batik", lain: ["kemeja batik", "atasan batik"], untuk: PEMAKAI, kelompok: "atasan" },
  { slug: "koko", nama: "Koko", lain: ["baju koko", "kurta"], untuk: ["pria", "anak"], kelompok: "atasan" },
  { slug: "kebaya", nama: "Kebaya", untuk: ["wanita", "anak"], kelompok: "kebaya" },
  { slug: "gamis", nama: "Gamis", lain: ["abaya", "jubah"], untuk: ["wanita", "anak"], kelompok: "terusan" },
  { slug: "dress", nama: "Dress", lain: ["gaun", "terusan"], untuk: ["wanita", "anak"], kelompok: "terusan" },
  { slug: "rok", nama: "Rok", untuk: ["wanita", "anak"], kelompok: "rok" },
  { slug: "celana", nama: "Celana", lain: ["kulot"], untuk: PEMAKAI, kelompok: "celana" },
  { slug: "jas", nama: "Jas dan blazer", lain: ["jas", "blazer"], untuk: ["pria", "wanita"], kelompok: "atasan" },
  { slug: "beskap", nama: "Beskap", untuk: ["pria"], kelompok: "atasan" },
  { slug: "rompi", nama: "Rompi", lain: ["vest"], untuk: ["pria", "wanita"], kelompok: "atasan" },
  { slug: "jaket", nama: "Jaket", untuk: PEMAKAI, kelompok: "atasan" },
  { slug: "outer", nama: "Outer dan cardigan", lain: ["outer", "cardigan"], untuk: ["wanita"], kelompok: "atasan" },
  { slug: "setelan", nama: "Setelan", untuk: PEMAKAI, kelompok: "setelan-celana" },
  { slug: "seragam", nama: "Seragam", untuk: PEMAKAI, kelompok: "setelan-celana" },
  { slug: "piyama", nama: "Piyama", lain: ["baju tidur"], untuk: PEMAKAI, kelompok: "setelan-celana" },
];

const kecil = (teks: string) => teks.trim().toLowerCase();

/** Semua penulisan sebuah jenis dalam huruf kecil, untuk dicocokkan dengan produk. */
export const penulisanJenis = (j: JenisBusana) => [kecil(j.nama), ...(j.lain ?? [])];

export const jenisDariSlug = (slug: string | null | undefined) =>
  JENIS_BUSANA.find((j) => j.slug === slug) ?? null;

export type PilihanJenis = { slug: string; nama: string; jumlah: number };

/**
 * Pilihan filter untuk satu kategori: yang ada produknya lebih dulu. Jenis tanpa
 * produk tetap ditawarkan karena bisa dibuat custom. Kategori di luar pria, wanita,
 * dan anak (misalnya seragam) hanya memuat jenis yang memang ada.
 */
export function pilihanJenis(jenisProduk: (string | null | undefined)[], kategori: string | null) {
  const isi = jenisProduk.map((j) => kecil(j ?? ""));
  const semua = JENIS_BUSANA.map((j) => ({
    ...j,
    jumlah: isi.filter((x) => penulisanJenis(j).includes(x)).length,
  }));
  const cocok = (j: JenisBusana) => !kategori || (j.untuk as readonly string[]).includes(kategori);
  const ringkas = ({ slug, nama, jumlah }: PilihanJenis): PilihanJenis => ({ slug, nama, jumlah });
  return {
    ada: semua.filter((j) => j.jumlah > 0).map(ringkas),
    kosong: semua.filter((j) => j.jumlah === 0 && cocok(j)).map(ringkas),
  };
}
