import { jenisDariSlug, penulisanJenis } from "./jenis";
import { LABEL_DASAR } from "./ukuran";
import { WARNA } from "./warna";

// Saringan katalog dan produk serupa. Modul murni: dipakai klien, server, dan tes.

/** Batas bawah ikut terhitung, batas atas tidak. */
export const RENTANG_HARGA = [
  { nilai: "di-bawah-150rb", label: "Di bawah Rp 150.000", min: 0, maks: 150_000 },
  { nilai: "150rb-200rb", label: "Rp 150.000 – Rp 199.999", min: 150_000, maks: 200_000 },
  { nilai: "200rb-300rb", label: "Rp 200.000 – Rp 299.999", min: 200_000, maks: 300_000 },
  { nilai: "mulai-300rb", label: "Rp 300.000 ke atas", min: 300_000, maks: Infinity },
] as const;

/** Data secukupnya untuk menyaring satu produk. */
export type ProdukSaring = {
  slug: string;
  jenis: string | null;
  kategori: string | null;
  sizes: string[];
  price: number | null;
  warna: string[];
  /** Nama produk cocok dengan kata pencarian. */
  cocok: boolean;
};

export type Saringan = {
  /** Slug jenis busana. */
  jenis?: string | null;
  ukuran: string[];
  /** Nilai dari RENTANG_HARGA. */
  harga?: string | null;
  warna: string[];
};

/** Di dalam satu kelompok cukup salah satu yang cocok; antarkelompok harus cocok semua. */
export function saringProduk<P extends ProdukSaring>(produk: P[], s: Saringan): P[] {
  const jenis = jenisDariSlug(s.jenis);
  const penulisan = jenis && penulisanJenis(jenis);
  const harga = RENTANG_HARGA.find((h) => h.nilai === s.harga);
  return produk.filter(
    (p) =>
      p.cocok &&
      (!penulisan || penulisan.includes((p.jenis ?? "").trim().toLowerCase())) &&
      (s.ukuran.length === 0 || s.ukuran.some((u) => p.sizes.includes(u))) &&
      (!harga || (!!p.price && p.price >= harga.min && p.price < harga.maks)) &&
      (s.warna.length === 0 || s.warna.some((w) => p.warna.includes(w)))
  );
}

export type Pilihan = { nilai: string; label: string; jumlah: number };
export type PilihanSaringan = { ukuran: Pilihan[]; harga: Pilihan[]; warna: Pilihan[] };

const urutanUkuran = (u: string) => {
  const i = (LABEL_DASAR as readonly string[]).indexOf(u);
  return i < 0 ? LABEL_DASAR.length : i;
};

/**
 * Pilihan yang ada di kategori ini. Jumlahnya mengikuti saringan lain yang sedang
 * aktif, jadi angka di setiap pilihan sama dengan hasil bila pilihan itu ditekan.
 */
export function pilihanSaringan(produk: ProdukSaring[], s: Saringan): PilihanSaringan {
  const hitung = (ubahan: Partial<Saringan>) => saringProduk(produk, { ...s, ...ubahan }).length;
  const ukuran = [...new Set(produk.flatMap((p) => p.sizes))].sort(
    (a, b) => urutanUkuran(a) - urutanUkuran(b) || a.localeCompare(b, "id", { numeric: true })
  );
  const warna = WARNA.filter((w) => produk.some((p) => p.warna.includes(w.nama)));
  return {
    ukuran: ukuran.map((u) => ({ nilai: u, label: u, jumlah: hitung({ ukuran: [u] }) })),
    harga: RENTANG_HARGA.map(({ nilai, label }) => ({ nilai, label, jumlah: hitung({ harga: nilai }) })),
    warna: warna.map(({ nama }) => ({ nilai: nama, label: nama, jumlah: hitung({ warna: [nama] }) })),
  };
}

/** Slug produk yang paling mirip: jenis paling menentukan, lalu kategori, warna, dan harga. */
export function produkSerupa(produk: ProdukSaring[], slug: string, maks = 4): string[] {
  const acuan = produk.find((p) => p.slug === slug);
  if (!acuan) return [];
  const sama = (a: string | null, b: string | null) => !!a && !!b && a.toLowerCase() === b.toLowerCase();
  const selisih = (p: ProdukSaring) =>
    p.price && acuan.price ? Math.abs(p.price - acuan.price) / Math.max(p.price, acuan.price) : 1;
  return produk
    .filter((p) => p.slug !== slug && (sama(p.jenis, acuan.jenis) || sama(p.kategori, acuan.kategori)))
    .map((p) => ({
      slug: p.slug,
      nilai:
        (sama(p.jenis, acuan.jenis) ? 4 : 0) +
        (sama(p.kategori, acuan.kategori) ? 3 : 0) +
        (p.warna.some((w) => acuan.warna.includes(w)) ? 1 : 0) +
        (1 - selisih(p)),
    }))
    .sort((a, b) => b.nilai - a.nilai)
    .slice(0, maks)
    .map((p) => p.slug);
}
