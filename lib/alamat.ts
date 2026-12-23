import type { Alamat } from "@/lib/tipe";

// Aturan alamat yang sama untuk akun, pengantaran, dan penagihan.

export const PROVINSI = [
  "Aceh",
  "Sumatera Utara",
  "Sumatera Barat",
  "Riau",
  "Kepulauan Riau",
  "Jambi",
  "Sumatera Selatan",
  "Kepulauan Bangka Belitung",
  "Bengkulu",
  "Lampung",
  "Daerah Khusus Ibukota Jakarta",
  "Banten",
  "Jawa Barat",
  "Jawa Tengah",
  "Daerah Istimewa Yogyakarta",
  "Jawa Timur",
  "Bali",
  "Nusa Tenggara Barat",
  "Nusa Tenggara Timur",
  "Kalimantan Barat",
  "Kalimantan Tengah",
  "Kalimantan Selatan",
  "Kalimantan Timur",
  "Kalimantan Utara",
  "Sulawesi Utara",
  "Gorontalo",
  "Sulawesi Tengah",
  "Sulawesi Barat",
  "Sulawesi Selatan",
  "Sulawesi Tenggara",
  "Maluku",
  "Maluku Utara",
  "Papua",
  "Papua Barat",
  "Papua Barat Daya",
  "Papua Tengah",
  "Papua Pegunungan",
  "Papua Selatan",
];

export const alamatKosong: Alamat = {
  jalan: "",
  patokan: "",
  kecamatan: "",
  kota: "",
  provinsi: "",
  kodePos: "",
};

export type GalatAlamat = Partial<Record<keyof Alamat, string>>;

export function galatAlamat(a: Alamat): GalatAlamat {
  const g: GalatAlamat = {};
  if (a.jalan.trim().length < 5) g.jalan = "Tulis alamat lengkap (jalan dan nomor rumah).";
  if (a.kecamatan.trim().length < 2) g.kecamatan = "Kecamatan wajib diisi.";
  if (a.kota.trim().length < 2) g.kota = "Kota atau kabupaten wajib diisi.";
  if (a.provinsi.trim().length < 2) g.provinsi = "Pilih provinsi.";
  if (!/^\d{5}$/.test(a.kodePos.trim())) g.kodePos = "Kode pos harus 5 angka.";
  return g;
}

export const alamatLengkap = (a: Alamat) => Object.keys(galatAlamat(a)).length === 0;

export function formatAlamat(a: Alamat): string {
  const jalan = a.patokan?.trim() ? `${a.jalan} (${a.patokan.trim()})` : a.jalan;
  return `${[jalan, a.kecamatan, a.kota, a.provinsi].filter((x) => x.trim()).join(", ")} ${a.kodePos}`.trim();
}
