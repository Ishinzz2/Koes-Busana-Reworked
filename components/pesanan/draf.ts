"use client";

import { useEffect, useState } from "react";
import type { Alamat } from "@/lib/tipe";
import type { CaraUkur, JadwalUkur } from "@/lib/ukuran";

export type ItemDraf = { kunci: string; productId: string; ukuran: string | null; jumlah: number };
/** Nilai disimpan sebagai teks agar isian setengah jadi tidak hilang. */
export type UkuranDraf = { kunci: string; namaUkuran: string; nilai: string; satuan: "cm" | "inci" };

export type Draf = {
  langkah: 1 | 2;
  items: ItemDraf[];
  kontak: string;
  kirimUpdate: boolean;
  namaDepan: string;
  namaBelakang: string;
  namaPemesan: string;
  noWhatsapp: string;
  patokan: string;
  catatan: string;
  caraUkur: CaraUkur;
  ukuranBadan: UkuranDraf[];
  jadwalUkur: JadwalUkur;
  pengambilan: "ambil" | "kirim";
  alamatKirim: Alamat;
  simpanInfo: boolean;
  alamatPenagihanSama: boolean;
  alamatPenagihan: string;
  skemaPembayaran: "lunas" | "dp";
  metodePembayaran: "qris" | "transfer" | "butik";
  kodeDiskon: string;
};

const KUNCI = "koes-draf-pesanan";

export const kunciBaru = () => Math.random().toString(36).slice(2);

export const drafKosong: Draf = {
  langkah: 1,
  items: [],
  kontak: "",
  kirimUpdate: false,
  namaDepan: "",
  namaBelakang: "",
  namaPemesan: "",
  noWhatsapp: "",
  patokan: "",
  catatan: "",
  caraUkur: "standar",
  ukuranBadan: [],
  jadwalUkur: { tanggal: "", jam: "" },
  pengambilan: "kirim",
  alamatKirim: { jalan: "", kecamatan: "", kota: "", provinsi: "Daerah Khusus Ibukota Jakarta", kodePos: "" },
  simpanInfo: false,
  alamatPenagihanSama: true,
  alamatPenagihan: "",
  skemaPembayaran: "lunas",
  metodePembayaran: "qris",
  kodeDiskon: "",
};

function bacaDraf(): Draf {
  try {
    const isi = JSON.parse(sessionStorage.getItem(KUNCI) ?? "null");
    if (isi && Array.isArray(isi.items)) {
      const langkah = isi.langkah === 2 ? 2 : 1;
      const metodePembayaran =
        isi.metodePembayaran === "transfer" || isi.metodePembayaran === "butik"
          ? isi.metodePembayaran
          : "qris";
      return {
        ...drafKosong,
        ...isi,
        alamatKirim: { ...drafKosong.alamatKirim, ...(isi.alamatKirim ?? {}) },
        langkah,
        metodePembayaran,
      };
    }
  } catch {
    // Draf rusak atau penyimpanan diblokir: mulai dari kosong.
  }
  return drafKosong;
}

export function hapusDraf() {
  try {
    sessionStorage.removeItem(KUNCI);
  } catch {
    // Penyimpanan diblokir browser; tidak ada yang perlu dihapus.
  }
}

/**
 * Draf pesanan di sessionStorage, supaya isian tidak hilang saat pengunjung
 * masuk akun di tengah jalan atau memuat ulang halaman.
 */
export function useDraf(siapkan: (draf: Draf) => Draf) {
  const [draf, setDraf] = useState<Draf | null>(null);

  useEffect(() => {
    // sessionStorage hanya ada di browser, jadi dibaca setelah hidrasi.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraf(siapkan(bacaDraf()));
    // Hanya sekali saat halaman dibuka.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!draf) return;
    try {
      sessionStorage.setItem(KUNCI, JSON.stringify(draf));
    } catch {
      // Draf tetap ada di memori walau tidak bisa disimpan.
    }
  }, [draf]);

  return [draf, (ubahan: Partial<Draf>) => setDraf((d) => (d ? { ...d, ...ubahan } : d))] as const;
}
