"use client";

import { useState } from "react";

export class GalatKlien extends Error {
  constructor(
    pesan: string,
    readonly status: number,
    readonly data: Record<string, unknown> = {}
  ) {
    super(pesan);
  }
}

/** Panggil API situs. Galat server dilempar sebagai pesan siap tampil. */
export async function kirim<T = Record<string, unknown>>(
  url: string,
  isi?: unknown,
  method = "POST"
): Promise<T> {
  const form = isi instanceof FormData;
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: form || isi === undefined ? undefined : { "Content-Type": "application/json" },
      body: form ? isi : isi === undefined ? undefined : JSON.stringify(isi),
    });
  } catch {
    throw new GalatKlien("Tidak bisa terhubung. Periksa koneksi internet lalu coba lagi.", 0);
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const pesan = typeof data.error === "string" ? data.error : "Terjadi kesalahan. Coba lagi.";
    throw new GalatKlien(pesan, res.status, data);
  }
  return data as T;
}

/**
 * Pindah halaman dengan muat penuh. Dipakai saat sesi berubah atau menuju situs
 * lain, supaya tidak ada data sesi lama yang tertinggal. Promise sengaja tidak
 * selesai agar tombol tetap memuat sampai halaman berganti.
 */
export function muatPenuh(url: string): Promise<never> {
  window.location.assign(url);
  return new Promise(() => {});
}

/** Status memuat dan pesan galat untuk satu tindakan. */
export function useAksi() {
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function jalankan(aksi: () => Promise<unknown>): Promise<boolean> {
    setMemuat(true);
    setGalat(null);
    try {
      await aksi();
      return true;
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Terjadi kesalahan. Coba lagi.");
      return false;
    } finally {
      setMemuat(false);
    }
  }

  return { memuat, galat, setGalat, jalankan };
}
