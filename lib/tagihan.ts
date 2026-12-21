import type { JenisBayar, StatusBayar, Tagihan } from "@/lib/tipe";

// Hitungan tagihan murni: dipakai server untuk menetapkan nominal dan oleh
// antarmuka untuk menampilkannya, sehingga keduanya tidak mungkin berbeda.

export const DP_PERSEN = 50;

/** Ongkos kirim tetap untuk ekspedisi reguler, sama dengan yang tampil di form. */
export const ONGKIR_REGULER = 15_000;

/** Produk tanpa harga katalog: harganya baru ada setelah admin menetapkannya. */
export const adaKonsultasi = (harga: (number | null | undefined)[]) => harga.some((h) => !h);

export function nomorInvoiceDari(nomorPesanan: string): string {
  return `INV-${nomorPesanan.replace(/^KB-/, "")}`;
}

export function jumlahDPDari(total: number, persen = DP_PERSEN): number {
  return Math.round((total * persen) / 100);
}

export function statusBayarDari(total: number, dibayar: number, dp: number): StatusBayar {
  if (dibayar <= 0) return "belum_bayar";
  if (dibayar > total) return "lebih";
  if (dibayar >= total) return "lunas";
  if (dibayar >= dp) return "dp_terbayar";
  return "kurang_dp";
}

/** Produksi hanya boleh dimulai setelah DP terpenuhi. */
export function dpTerpenuhi(status: string | null | undefined): boolean {
  return status === "dp_terbayar" || status === "lunas" || status === "lebih";
}

export function sudahLunas(status: string | null | undefined): boolean {
  return status === "lunas" || status === "lebih";
}

type RingkasTagihan = Pick<Tagihan, "totalTagihan" | "jumlahDP" | "jumlahDibayar">;

/**
 * Nominal untuk satu jenis pembayaran, atau null bila jenis itu tidak berlaku.
 * Nominal selalu dihitung di server; klien tidak pernah menentukannya.
 */
export function nominalUntuk(jenis: JenisBayar, t: RingkasTagihan): number | null {
  const sisa = t.totalTagihan - t.jumlahDibayar;
  if (sisa <= 0) return null;
  if (jenis === "dp") {
    const kurang = t.jumlahDP - t.jumlahDibayar;
    return kurang > 0 ? kurang : null;
  }
  if (jenis === "penuh") return t.jumlahDibayar === 0 ? t.totalTagihan : null;
  return t.jumlahDibayar >= t.jumlahDP ? sisa : null;
}

export function pilihanBayar(t: RingkasTagihan): { jenis: JenisBayar; jumlah: number }[] {
  return (["dp", "pelunasan", "penuh"] as const).flatMap((jenis) => {
    const jumlah = nominalUntuk(jenis, t);
    return jumlah === null ? [] : [{ jenis, jumlah }];
  });
}
