import { labelPemakai, type Pemakai } from "./jenis";

// Pesanan dengan desain sendiri. Modul murni: dipakai klien, server, dan tes.

export const ANGGARAN = {
  "di-bawah-300rb": "Di bawah Rp 300.000",
  "300rb-600rb": "Rp 300.000 – Rp 600.000",
  "600rb-1jt": "Rp 600.000 – Rp 1.000.000",
  "di-atas-1jt": "Di atas Rp 1.000.000",
} as const;
export type Anggaran = keyof typeof ANGGARAN;

export type DesainCustom = {
  jenis: string;
  untuk: Pemakai;
  deskripsi: string;
  bahan?: string | null;
  anggaran?: Anggaran | null;
  /** Tanggal pakaian dibutuhkan (YYYY-MM-DD), bukan janji target selesai. */
  dibutuhkan?: string | null;
};

/** Batas potong satu permintaan; seragam bisa jauh lebih banyak dari pesanan katalog. */
export const MAKS_POTONG_CUSTOM = 500;

export type RincianUkuran = { ukuran: string; jumlah: number };

/** Nama item pesanan, misalnya "Kebaya Wanita (desain custom)". */
export const namaDesain = (d: Pick<DesainCustom, "jenis" | "untuk">) =>
  `${d.jenis} ${labelPemakai[d.untuk]} (desain custom)`;
