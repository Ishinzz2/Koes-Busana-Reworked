// Baris isian ukuran badan: menyusun, memilih yang tampil, dan memeriksanya.
// Tanpa React, jadi bisa diuji langsung.

import type { Ukuran } from "@/lib/tipe";
import { NAMA_UKURAN } from "@/lib/ukuran";
import { MAKS_UKURAN } from "@/lib/validation";
import { kunciBaru, type UkuranDraf } from "./draf";

export { MAKS_UKURAN };

export const barisUkuran = (namaUkuran: string, isi: Partial<UkuranDraf> = {}): UkuranDraf => ({
  kunci: kunciBaru(),
  namaUkuran,
  nilai: "",
  satuan: "cm",
  ...isi,
});

const dariUkuran = ({ namaUkuran, nilai, satuan }: Ukuran) =>
  barisUkuran(namaUkuran, {
    nilai: String(nilai).replace(".", ","),
    satuan: satuan === "inci" ? "inci" : "cm",
  });

/**
 * Satu baris untuk setiap titik ukur yang dikenal, terisi dari `ada`. Ukuran di
 * luar daftar ditandai `tambahan` dan ditaruh di akhir. Juga dipakai membetulkan
 * draf lama yang daftar titiknya belum lengkap.
 */
function lengkapi(ada: UkuranDraf[]): UkuranDraf[] {
  return [
    ...NAMA_UKURAN.map((n) => ada.find((b) => b.namaUkuran === n && !b.tambahan) ?? barisUkuran(n)),
    ...ada
      .filter((b) => b.tambahan || !NAMA_UKURAN.includes(b.namaUkuran))
      .map((b) => ({ ...b, tambahan: true })),
  ];
}

export const barisLengkap = (ukuran: Ukuran[] = []) => lengkapi(ukuran.map(dariUkuran));
export const segarkanBaris = (baris: UkuranDraf[]) => lengkapi(baris);

/**
 * Baris yang ditampilkan dan dikirim. Dengan `wajib`, hanya titik untuk pakaian
 * yang dipilih ditambah ukuran tambahan; nilai titik lain tetap tersimpan di draf
 * bila modelnya dipilih lagi. Tanpa `wajib`, semua baris.
 */
export const barisTampil = (baris: UkuranDraf[], wajib?: string[]) =>
  wajib ? baris.filter((b) => b.tambahan || wajib.includes(b.namaUkuran)) : baris;

const keAngka = (nilai: string) => Number(nilai.trim().replace(",", "."));

/** Null bila nilainya bisa dipakai. */
export function galatNilai(b: UkuranDraf, wajib = false): string | null {
  if (!b.nilai.trim()) return wajib ? "Wajib diisi" : null;
  const n = keAngka(b.nilai);
  return n >= 1 && n <= 500 ? null : "Isi angka antara 1 dan 500";
}

/** Baris kosong diabaikan; koma desimal diterima. */
export const keUkuran = (baris: UkuranDraf[]): Ukuran[] =>
  baris
    .filter((b) => b.nilai.trim())
    .map((b) => ({ namaUkuran: b.namaUkuran.trim(), nilai: keAngka(b.nilai), satuan: b.satuan }));

/** Pemeriksaan yang sama dengan server, dengan pesan untuk pelanggan. */
export function galatUkuran(baris: UkuranDraf[], wajib: string[] = []): string | null {
  const kosong = wajib.filter((n) => !baris.some((b) => b.namaUkuran === n && b.nilai.trim()));
  if (kosong.length > 0) return `${kosong.length} ukuran wajib belum diisi: ${kosong.join(", ")}.`;
  const nama = new Set<string>();
  for (const b of baris.filter((x) => x.nilai.trim())) {
    const n = b.namaUkuran.trim();
    if (n.length < 2) return "Beri nama pada setiap ukuran yang diisi.";
    if (galatNilai(b)) return `${n} harus angka antara 1 dan 500.`;
    if (nama.has(n.toLowerCase())) return `${n} terisi dua kali. Hapus salah satunya.`;
    nama.add(n.toLowerCase());
  }
  return null;
}
