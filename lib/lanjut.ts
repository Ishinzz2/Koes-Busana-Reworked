/**
 * Alamat tujuan setelah masuk. Hanya path di situs ini yang diterima, supaya
 * tautan masuk tidak bisa dipakai untuk mengalihkan ke situs lain.
 */
export function tujuanAman(nilai: unknown, bawaan = "/akun"): string {
  if (typeof nilai !== "string" || !nilai.startsWith("/")) return bawaan;
  try {
    const url = new URL(nilai, "http://situs.invalid");
    return url.origin === "http://situs.invalid" ? url.pathname + url.search : bawaan;
  } catch {
    return bawaan;
  }
}
