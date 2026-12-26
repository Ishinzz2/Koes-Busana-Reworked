"use client";

import { useEffect, useRef, useState } from "react";
import { alamatKosong } from "@/lib/alamat";
import type { Alamat } from "@/lib/tipe";
import type { CaraUkur, JadwalUkur } from "@/lib/ukuran";

export type ItemDraf = {
  kunci: string;
  productId: string;
  ukuran: string | null;
  /** Null bila produknya tidak punya data warna. */
  warna: string | null;
  jumlah: number;
};
/** Nilai disimpan sebagai teks agar isian setengah jadi tidak hilang. */
export type UkuranDraf = {
  kunci: string;
  namaUkuran: string;
  nilai: string;
  satuan: "cm" | "inci";
  /** Ditambahkan sendiri oleh pengisi, di luar titik ukur yang dikenal. */
  tambahan?: boolean;
};

/** "utama": sama dengan pengiriman, atau tanpa alamat bila diambil di butik. */
export type SumberTagihan = "utama" | "akun" | "lain";

export type Draf = {
  langkah: 1 | 2;
  items: ItemDraf[];
  /** False: memakai nama di akun. */
  namaLain: boolean;
  namaPenerima: string;
  noWhatsapp: string;
  catatan: string;
  caraUkur: CaraUkur;
  ukuranBadan: UkuranDraf[];
  jadwalUkur: JadwalUkur;
  pengambilan: "ambil" | "kirim";
  alamatKirim: Alamat;
  /** False: memakai alamat di akun bila ada. */
  alamatBaru: boolean;
  simpanAlamat: boolean;
  penagihan: SumberTagihan;
  alamatPenagihan: Alamat;
  skemaPembayaran: "lunas" | "dp";
  metodePembayaran: "qris" | "transfer" | "butik";
};

const KUNCI = "koes-draf-pesanan";

export const kunciBaru = () => Math.random().toString(36).slice(2);

export const drafKosong: Draf = {
  langkah: 1,
  items: [],
  namaLain: false,
  namaPenerima: "",
  noWhatsapp: "",
  catatan: "",
  caraUkur: "standar",
  ukuranBadan: [],
  jadwalUkur: { tanggal: "", jam: "" },
  pengambilan: "kirim",
  alamatKirim: alamatKosong,
  alamatBaru: false,
  simpanAlamat: false,
  penagihan: "utama",
  alamatPenagihan: alamatKosong,
  skemaPembayaran: "lunas",
  metodePembayaran: "qris",
};

export const pakaiAlamatAkun = (d: Draf, akun: Alamat | null) => akun !== null && !d.alamatBaru;

export const alamatKirimDari = (d: Draf, akun: Alamat | null): Alamat | null =>
  d.pengambilan === "ambil" ? null : pakaiAlamatAkun(d, akun) ? akun : d.alamatKirim;

/** Pilihan "alamat di akun" gugur bila akun tidak punya alamat atau sudah dipakai untuk pengiriman. */
export function sumberTagihan(d: Draf, akun: Alamat | null): SumberTagihan {
  if (d.penagihan !== "akun") return d.penagihan;
  return akun && !(d.pengambilan === "kirim" && pakaiAlamatAkun(d, akun)) ? "akun" : "utama";
}

export function alamatTagihanDari(d: Draf, akun: Alamat | null): Alamat | null {
  const sumber = sumberTagihan(d, akun);
  return sumber === "lain" ? d.alamatPenagihan : sumber === "akun" ? akun : alamatKirimDari(d, akun);
}

export const namaPenerimaDari = (d: Draf, namaAkun: string) =>
  (d.namaLain ? d.namaPenerima : namaAkun).trim();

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
        alamatKirim: { ...alamatKosong, ...isi.alamatKirim },
        // Draf versi lama menyimpan alamat penagihan sebagai teks.
        alamatPenagihan:
          typeof isi.alamatPenagihan === "object" ? { ...alamatKosong, ...isi.alamatPenagihan } : alamatKosong,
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
  const terkirim = useRef(false);

  useEffect(() => {
    // sessionStorage hanya ada di browser, jadi dibaca setelah hidrasi.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraf(siapkan(bacaDraf()));
    // Hanya sekali saat halaman dibuka.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!draf || terkirim.current) return;
    try {
      sessionStorage.setItem(KUNCI, JSON.stringify(draf));
    } catch {
      // Draf tetap ada di memori walau tidak bisa disimpan.
    }
  }, [draf]);

  /**
   * Dipanggil setelah pesanan tersimpan di server. Perubahan berikutnya (misalnya
   * ganti cara bayar) tidak disimpan lagi, supaya muat ulang halaman tidak
   * mengirim pesanan yang sama dua kali.
   */
  function tandaiTerkirim() {
    terkirim.current = true;
    hapusDraf();
  }

  return [
    draf,
    (ubahan: Partial<Draf>) => setDraf((d) => (d ? { ...d, ...ubahan } : d)),
    tandaiTerkirim,
  ] as const;
}
