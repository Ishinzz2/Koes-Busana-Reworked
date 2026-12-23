import { modeLokal } from "@/sanity/lib/konfigurasi";
import { BATAS_BAYAR_MENIT } from "@/lib/batas-bayar";
import { BATAS_TANGANI_JAM } from "@/lib/batas-tangani";
import { petaDari, siteName } from "@/lib/site";
import { DP_PERSEN } from "@/lib/tagihan";
import { ANGKA_DASAR, KATEGORI_DASAR, KOLOM_DASAR, LABEL_DASAR, type AngkaDasar } from "@/lib/ukuran";

// Pengaturan toko yang bisa diubah admin. Modul murni: dipakai server, klien, dan
// tes. Isian yang kosong selalu kembali ke nilai environment atau bawaan kode, jadi
// situs tetap jalan sebelum panel pengaturan pernah disimpan.

export type Rekening = { bank: string; nomor: string; atasNama: string; contoh: boolean };

/** Bagian yang boleh sampai ke browser semua orang. */
export type PengaturanPublik = {
  toko: { alamat: string; alamatLengkap: string; jam: string; ringkas: string };
  /** Null bila belum diatur; pilihan transfer bank lalu disembunyikan. */
  rekening: Rekening | null;
  /** Format internasional tanpa plus. Null menyembunyikan tombol WhatsApp. */
  whatsapp: string | null;
  petaTautan: string;
  petaSemat: string;
  dpPersen: number;
  batasBayarMenit: number;
  batasTanganiJam: number;
};

export type Pengaturan = PengaturanPublik & {
  /** Penerima kabar pesanan baru. Kosong berarti semua akun admin. */
  emailAdmin: string[];
  angkaDasar: AngkaDasar;
};

/** Isian mentah seperti tersimpan di database dan di formulir. */
export type IsianPengaturan = {
  alamat: string;
  alamatLengkap: string;
  jam: string;
  whatsapp: string;
  bankNama: string;
  bankNomor: string;
  bankAtasNama: string;
  dpPersen: number;
  batasBayarMenit: number;
  batasTanganiJam: number;
  emailAdmin: string[];
  angkaDasar: AngkaDasar;
};

export type PengaturanDb = Partial<{ [K in Exclude<keyof IsianPengaturan, "angkaDasar">]: IsianPengaturan[K] | null }> & {
  ukuranDasar?: { kategori: string; ukuran: string; nilai: number[] }[] | null;
};

export const RENTANG = {
  dpPersen: { min: 10, maks: 90, label: "Persentase DP" },
  batasBayarMenit: { min: 15, maks: 120, label: "Batas bayar QRIS dan GoPay" },
  batasTanganiJam: { min: 24, maks: 168, label: "Batas menangani pesanan" },
} as const;

const env = (nilai: string | undefined) => nilai?.trim() ?? "";

const AWAL = {
  alamat: "Ciledug, Kota Tangerang",
  alamatLengkap:
    env(process.env.NEXT_PUBLIC_ALAMAT_TOKO) ||
    "Jl. H. Bilin No.6, RT.002/RW.005, Paninggilan Utara, Kec. Ciledug, Kota Tangerang, Banten 15153",
  jam: "Senin–Sabtu, 09.00–17.00",
  whatsapp: env(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER),
  bankNama: env(process.env.NEXT_PUBLIC_BANK_NAMA),
  bankNomor: env(process.env.NEXT_PUBLIC_BANK_NOMOR),
  bankAtasNama: env(process.env.NEXT_PUBLIC_BANK_ATAS_NAMA),
  dpPersen: DP_PERSEN,
  batasBayarMenit: BATAS_BAYAR_MENIT,
  batasTanganiJam: BATAS_TANGANI_JAM,
};

function gabungAngka(baris: PengaturanDb["ukuranDasar"]): AngkaDasar {
  const hasil = structuredClone(ANGKA_DASAR);
  for (const k of KATEGORI_DASAR) {
    for (const u of LABEL_DASAR) {
      const nilai = baris?.find((b) => b.kategori === k && b.ukuran === u)?.nilai;
      if (nilai?.length === KOLOM_DASAR.length && nilai.every((n) => n > 0)) hasil[k][u] = [...nilai];
    }
  }
  return hasil;
}

/** Isian efektif: nilai tersimpan, lalu environment, lalu bawaan. */
export function isianDari(db: PengaturanDb | null): IsianPengaturan {
  // Rekening diambil satu paket supaya nomor dan nama pemilik tidak tercampur.
  const bankDb = Boolean(db?.bankNama && db.bankNomor && db.bankAtasNama);
  return {
    alamat: db?.alamat || AWAL.alamat,
    alamatLengkap: db?.alamatLengkap || AWAL.alamatLengkap,
    jam: db?.jam || AWAL.jam,
    whatsapp: db?.whatsapp || AWAL.whatsapp,
    bankNama: (bankDb && db!.bankNama) || AWAL.bankNama,
    bankNomor: (bankDb && db!.bankNomor) || AWAL.bankNomor,
    bankAtasNama: (bankDb && db!.bankAtasNama) || AWAL.bankAtasNama,
    dpPersen: db?.dpPersen ?? AWAL.dpPersen,
    batasBayarMenit: db?.batasBayarMenit ?? AWAL.batasBayarMenit,
    batasTanganiJam: db?.batasTanganiJam ?? AWAL.batasTanganiJam,
    emailAdmin: db?.emailAdmin ?? [],
    angkaDasar: gabungAngka(db?.ukuranDasar),
  };
}

export function pengaturanDari(db: PengaturanDb | null): Pengaturan {
  const i = isianDari(db);
  const nomor = i.whatsapp.replace(/\D/g, "").replace(/^0/, "62");
  return {
    toko: {
      alamat: i.alamat,
      alamatLengkap: i.alamatLengkap,
      jam: i.jam,
      ringkas: `${i.alamat} · ${i.jam}`,
    },
    rekening:
      i.bankNama && i.bankNomor && i.bankAtasNama
        ? { bank: i.bankNama, nomor: i.bankNomor, atasNama: i.bankAtasNama, contoh: false }
        : modeLokal
          ? { bank: "BCA", nomor: "1234567890", atasNama: "Koes Busana", contoh: true }
          : null,
    whatsapp: nomor.length >= 10 ? nomor : null,
    ...petaDari(`${siteName}, ${i.alamatLengkap}`),
    dpPersen: i.dpPersen,
    batasBayarMenit: i.batasBayarMenit,
    batasTanganiJam: i.batasTanganiJam,
    emailAdmin: i.emailAdmin,
    angkaDasar: i.angkaDasar,
  };
}

/** Buang bagian internal sebelum dikirim ke browser. */
export const bagianPublik = (p: Pengaturan): PengaturanPublik => ({
  toko: p.toko,
  rekening: p.rekening,
  whatsapp: p.whatsapp,
  petaTautan: p.petaTautan,
  petaSemat: p.petaSemat,
  dpPersen: p.dpPersen,
  batasBayarMenit: p.batasBayarMenit,
  batasTanganiJam: p.batasTanganiJam,
});
