// Validasi payload server-side yang dipakai bersama oleh route API.
// Semua fungsi mengembalikan hasil terdiskriminasi agar pemanggil tidak
// pernah menerima nilai yang belum tervalidasi.

import type { Alamat } from "@/lib/tipe";

export type Hasil<T> = { ok: true; data: T } | { ok: false; error: string };

export function teks(
  nilai: unknown,
  opsi: { min?: number; maks?: number; label: string }
): Hasil<string> {
  if (typeof nilai !== "string") {
    return { ok: false, error: `${opsi.label} harus berupa teks` };
  }
  const bersih = nilai.trim();
  if (opsi.min !== undefined && bersih.length < opsi.min) {
    return { ok: false, error: `${opsi.label} minimal ${opsi.min} karakter` };
  }
  if (opsi.maks !== undefined && bersih.length > opsi.maks) {
    return { ok: false, error: `${opsi.label} maksimal ${opsi.maks} karakter` };
  }
  return { ok: true, data: bersih };
}

export function angka(
  nilai: unknown,
  opsi: { min?: number; maks?: number; bulat?: boolean; label: string }
): Hasil<number> {
  if (typeof nilai !== "number" || !Number.isFinite(nilai)) {
    return { ok: false, error: `${opsi.label} harus berupa angka` };
  }
  if (opsi.bulat && !Number.isInteger(nilai)) {
    return { ok: false, error: `${opsi.label} harus bilangan bulat` };
  }
  if (opsi.min !== undefined && nilai < opsi.min) {
    return { ok: false, error: `${opsi.label} minimal ${opsi.min}` };
  }
  if (opsi.maks !== undefined && nilai > opsi.maks) {
    return { ok: false, error: `${opsi.label} maksimal ${opsi.maks}` };
  }
  return { ok: true, data: nilai };
}

export function email(nilai: unknown): Hasil<string> {
  const dasar = teks(nilai, { min: 3, maks: 254, label: "Email" });
  if (!dasar.ok) return dasar;
  const bersih = dasar.data.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(bersih)) {
    return { ok: false, error: "Format email tidak valid" };
  }
  return { ok: true, data: bersih };
}

export function nomorWa(nilai: unknown): Hasil<string> {
  if (typeof nilai !== "string") {
    return { ok: false, error: "Nomor WhatsApp harus berupa teks" };
  }
  const digit = nilai.replace(/\D/g, "");
  if (digit.length < 9 || digit.length > 15) {
    return { ok: false, error: "Nomor WhatsApp harus 9-15 digit" };
  }
  return { ok: true, data: digit };
}

export function satuDari<T extends string>(
  nilai: unknown,
  pilihan: readonly T[],
  label: string
): Hasil<T> {
  if (typeof nilai !== "string" || !pilihan.includes(nilai as T)) {
    return { ok: false, error: `${label} tidak valid` };
  }
  return { ok: true, data: nilai as T };
}

export function objek(nilai: unknown): Hasil<Record<string, unknown>> {
  if (typeof nilai !== "object" || nilai === null || Array.isArray(nilai)) {
    return { ok: false, error: "Data tidak valid" };
  }
  return { ok: true, data: nilai as Record<string, unknown> };
}

// Tanggal ISO (YYYY-MM-DD) untuk field bertipe Sanity `date`.
export function tanggalIso(nilai: unknown, label: string): Hasil<string> {
  const dasar = teks(nilai, { min: 10, maks: 10, label });
  if (!dasar.ok) return dasar;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dasar.data)) {
    return { ok: false, error: `${label} harus format YYYY-MM-DD` };
  }
  const d = new Date(`${dasar.data}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) {
    return { ok: false, error: `${label} bukan tanggal yang valid` };
  }
  return { ok: true, data: dasar.data };
}

export function url(nilai: unknown, label: string): Hasil<string> {
  const dasar = teks(nilai, { min: 8, maks: 2048, label });
  if (!dasar.ok) return dasar;
  try {
    const u = new URL(dasar.data);
    if (u.protocol !== "https:" && u.protocol !== "http:") {
      return { ok: false, error: `${label} harus URL http/https` };
    }
    return { ok: true, data: u.toString() };
  } catch {
    return { ok: false, error: `${label} bukan URL yang valid` };
  }
}

/** Alamat lengkap; patokan boleh kosong. */
export function alamat(nilai: unknown): Hasil<Alamat> {
  const o = objek(nilai);
  if (!o.ok) return { ok: false, error: "Alamat tidak valid" };
  const aturan = [
    ["jalan", "Alamat (jalan dan nomor)", 5, 200],
    ["patokan", "Patokan", 0, 120],
    ["kecamatan", "Kecamatan", 2, 80],
    ["kota", "Kota atau kabupaten", 2, 80],
    ["provinsi", "Provinsi", 2, 80],
    ["kodePos", "Kode pos", 5, 5],
  ] as const;
  const data: Record<string, string> = {};
  for (const [kunci, label, min, maks] of aturan) {
    const isi = teks(o.data[kunci] ?? (kunci === "patokan" ? "" : undefined), { min, maks, label });
    if (!isi.ok) return isi;
    data[kunci] = isi.data;
  }
  if (!/^\d{5}$/.test(data.kodePos)) return { ok: false, error: "Kode pos harus 5 angka" };
  return { ok: true, data: data as Alamat };
}

/** Cukup untuk semua titik ukur ditambah beberapa ukuran khusus. */
export const MAKS_UKURAN = 40;

/** Daftar ukuran badan tanpa nama kembar. Kosong diperbolehkan. */
export function ukuranBadan(
  nilai: unknown
): Hasil<{ namaUkuran: string; nilai: number; satuan: "cm" | "inci" }[]> {
  if (nilai === undefined || nilai === null) return { ok: true, data: [] };
  if (!Array.isArray(nilai) || nilai.length > MAKS_UKURAN) {
    return { ok: false, error: `Ukuran badan maksimal ${MAKS_UKURAN} baris` };
  }
  const data: { namaUkuran: string; nilai: number; satuan: "cm" | "inci" }[] = [];
  for (const mentah of nilai) {
    const o = objek(mentah);
    if (!o.ok) return o;
    const nama = teks(o.data.namaUkuran, { min: 2, maks: 80, label: "Nama ukuran" });
    if (!nama.ok) return nama;
    if (data.some((u) => u.namaUkuran.toLowerCase() === nama.data.toLowerCase())) {
      return { ok: false, error: `${nama.data} terisi dua kali` };
    }
    const n = angka(o.data.nilai, { min: 1, maks: 500, label: nama.data });
    if (!n.ok) return n;
    const satuan = satuDari(o.data.satuan ?? "cm", ["cm", "inci"] as const, "Satuan");
    if (!satuan.ok) return satuan;
    data.push({ namaUkuran: nama.data, nilai: n.data, satuan: satuan.data });
  }
  return { ok: true, data };
}
