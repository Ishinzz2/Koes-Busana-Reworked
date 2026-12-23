import type { Tagihan } from "@/lib/tipe";

// Hitungan pengembalian dana. Modul murni: dipakai server, halaman, dan tes.

export const METODE_KEMBALI = ["transfer", "tunai", "midtrans"] as const;
export type MetodeKembali = (typeof METODE_KEMBALI)[number];

export const labelMetodeKembali: Record<MetodeKembali, string> = {
  transfer: "Transfer bank",
  tunai: "Tunai di toko",
  midtrans: "Lewat Midtrans",
};

export type Pengembalian = {
  _id: string;
  jumlah: number;
  /** YYYY-MM-DD, tanggal uang dikembalikan. */
  tanggal: string;
  metode: MetodeKembali;
  referensi?: string | null;
  adaBukti: boolean;
};

type Uang = Pick<Tagihan, "totalTagihan" | "jumlahDibayar" | "jumlahDikembalikan">;

/**
 * Uang yang masih harus dikembalikan: semuanya bila pesanan batal, atau hanya
 * kelebihannya bila pesanan tetap berjalan.
 */
export function harusDikembalikan(status: string, uang: Uang | null | undefined): number {
  if (!uang) return 0;
  const dipegang = uang.jumlahDibayar - uang.jumlahDikembalikan;
  return Math.max(0, status === "dibatalkan" ? dipegang : dipegang - uang.totalTagihan);
}
