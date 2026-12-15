// Aturan transisi status pesanan (state machine).
//
// Tujuan: admin tidak bisa memundurkan status (mis. "selesai" -> "baru") dan
// tidak bisa mengubah apa pun pada pesanan yang sudah final. Lompat maju
// (mis. "baru" -> "dijahit") tetap diperbolehkan karena di lapangan pesanan
// kadang dicatat setelah beberapa tahap selesai.

export const STATUS_PESANAN = [
  "baru",
  "dipotong",
  "dijahit",
  "finishing",
  "siap",
  "selesai",
  "dibatalkan",
] as const;

export type StatusPesanan = (typeof STATUS_PESANAN)[number];

// Urutan maju produksi. "dibatalkan" tidak ada di sini karena ia cabang,
// bukan tahap.
const URUTAN_MAJU: readonly StatusPesanan[] = [
  "baru",
  "dipotong",
  "dijahit",
  "finishing",
  "siap",
  "selesai",
];

export function statusTerminal(status: string): boolean {
  return status === "selesai" || status === "dibatalkan";
}

export function statusDikenal(status: string): status is StatusPesanan {
  return (STATUS_PESANAN as readonly string[]).includes(status);
}

/**
 * Apakah transisi dari `dari` ke `ke` boleh dilakukan.
 * - Status final (selesai/dibatalkan) tidak boleh berubah lagi.
 * - Tidak boleh mundur ke tahap sebelumnya.
 * - "dibatalkan" boleh dari tahap mana pun yang belum final.
 */
export function bolehTransisi(dari: string, ke: string): boolean {
  if (dari === ke) return false;
  if (!statusDikenal(dari) || !statusDikenal(ke)) return false;
  if (statusTerminal(dari)) return false;
  if (ke === "dibatalkan") return true;
  const i = URUTAN_MAJU.indexOf(dari as StatusPesanan);
  const j = URUTAN_MAJU.indexOf(ke as StatusPesanan);
  return i >= 0 && j > i;
}

export function pesanTransisiTidakSah(dari: string, ke: string): string {
  if (statusTerminal(dari)) {
    return `Pesanan sudah ${dari === "selesai" ? "selesai" : "dibatalkan"} dan tidak bisa diubah lagi`;
  }
  return `Status tidak bisa diubah dari "${dari}" ke "${ke}"`;
}

/** Tahap produksi: butuh DP terbayar dan bahan yang sudah dipotong dari stok. */
export function butuhStok(status: string): boolean {
  return statusDikenal(status) && !["baru", "dibatalkan"].includes(status);
}

/** Status pesanan boleh menerima revisi? */
export function bolehRevisi(status: string): boolean {
  return !statusTerminal(status);
}
