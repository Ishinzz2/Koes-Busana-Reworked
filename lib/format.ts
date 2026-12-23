export function formatRupiah(nilai: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(nilai);
}

// Zona waktu dikunci ke WIB supaya server (UTC di Vercel) dan browser
// menampilkan tanggal yang sama.
export function formatTanggal(iso: string | null | undefined) {
  if (!iso) return "";
  const tanggal = new Date(iso);
  if (Number.isNaN(tanggal.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(tanggal);
}

/** "26 Des 2026 pukul 14.05 WIB" */
export function formatWaktu(iso: string | null | undefined) {
  const tanggal = formatTanggal(iso);
  if (!tanggal) return "";
  const jam = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso!));
  return `${tanggal} pukul ${jam.replace(":", ".")} WIB`;
}

/** Tanggal YYYY-MM-DD menurut WIB. */
export function tanggalWib(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d);
}
