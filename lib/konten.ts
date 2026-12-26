import { LABEL_DASAR } from "./ukuran";

// Kelengkapan dan status tampil sebuah konten Studio. Modul murni: dipakai validasi
// skema, tombol, penanda di Studio, dan tes, supaya semuanya selalu sepakat.

export type Kekurangan = { isian: string; grup?: string; pesan: string };
type Dokumen = Record<string, unknown> | null | undefined;

const teks = (nilai: unknown) => (typeof nilai === "string" ? nilai.trim() : "");
const angkaSah = (nilai: unknown, min: number) =>
  typeof nilai === "number" && Number.isInteger(nilai) && nilai >= min;

function periksaProduk(d: NonNullable<Dokumen>): Kekurangan[] {
  const kurang: Kekurangan[] = [];
  const nama = teks(d.name);
  if (nama.length < 2 || nama.length > 100) {
    kurang.push({ isian: "name", grup: "utama", pesan: "Isi nama produk, 2 sampai 100 huruf." });
  }
  if (d.price != null && !angkaSah(d.price, 0)) {
    kurang.push({ isian: "price", grup: "utama", pesan: "Tulis harga dengan angka saja, misalnya 150000." });
  }
  if (!(d.category as { _ref?: string } | undefined)?._ref) {
    kurang.push({ isian: "category", grup: "utama", pesan: "Pilih produk ini untuk siapa." });
  }
  const ukuran = (d.sizes as string[] | undefined) ?? [];
  if (ukuran.length === 0) {
    kurang.push({ isian: "sizes", grup: "utama", pesan: "Centang minimal satu ukuran." });
  }
  if (d.berat != null && !angkaSah(d.berat, 1)) {
    kurang.push({ isian: "berat", grup: "keterangan", pesan: "Tulis berat dengan angka saja, misalnya 250." });
  }
  const khusus = periksaUkuranKhusus(d.tabelUkuran, ukuran);
  if (khusus) kurang.push({ isian: "tabelUkuran", grup: "lanjutan", pesan: khusus });
  return kurang;
}

function periksaUkuranKhusus(nilai: unknown, dijual: string[]): string | null {
  const baris = (nilai ?? []) as { ukuran?: string; angka?: { namaUkuran?: string; nilai?: number }[] }[];
  const nama = baris.map((b) => b.ukuran);
  if (nama.some((n) => !n)) return "Ukuran khusus punya baris kosong. Pilih ukurannya, atau hapus baris itu.";
  if (new Set(nama).size !== nama.length) return "Ada ukuran khusus yang ditulis dua kali.";
  const asing = nama.find((n) => !dijual.includes(n!) || !(LABEL_DASAR as readonly string[]).includes(n!));
  if (asing) return `Ukuran khusus ${asing} belum dicentang di Ukuran yang dijual.`;
  const salah = baris.some((b) =>
    (b.angka ?? []).some((a) => !a.namaUkuran || !(typeof a.nilai === "number" && a.nilai >= 1 && a.nilai <= 500))
  );
  return salah ? "Lengkapi bagian dan panjangnya (1 sampai 500 cm) di Ukuran khusus." : null;
}

/** Isian wajib yang belum benar; kosong berarti siap ditampilkan. */
export function periksaKonten(tipe: string, dokumen: Dokumen): Kekurangan[] {
  const d = dokumen ?? {};
  if (tipe === "product") return periksaProduk(d);
  if (tipe === "category") {
    const nama = teks(d.title);
    return nama.length >= 2 && nama.length <= 60
      ? []
      : [{ isian: "title", pesan: "Isi nama kategori, 2 sampai 60 huruf." }];
  }
  return [];
}

/** `mengirim`: situs sedang disegarkan. `tertunda`: situs tidak menjawab. */
export type TahapKirim = "mengirim" | "tampil" | "tertunda";

export type StatusKonten = {
  nada: "hijau" | "oranye" | "merah" | "biru" | "abu";
  /** Untuk penanda kecil di daftar. */
  singkat: string;
  judul: string;
  teks: string;
};

export function statusKonten(x: {
  adaDraf: boolean;
  adaTerbit: boolean;
  jumlahKurang: number;
  /** False bila produk sengaja disembunyikan. */
  dijual: boolean;
  tahap?: TahapKirim;
}): StatusKonten {
  if (x.adaDraf && x.jumlahKurang > 0) {
    return {
      nada: "merah",
      singkat: "Tertahan",
      judul: x.adaTerbit ? "Perubahan tertahan" : "Tertahan, belum tampil di website",
      teks: `${x.jumlahKurang} isian wajib perlu dibetulkan dulu:`,
    };
  }
  if (x.adaDraf) {
    return x.adaTerbit
      ? {
          nada: "oranye",
          singkat: "Ada perubahan",
          judul: "Ada perubahan yang belum tampil di website",
          teks: "Pelanggan masih melihat versi lama. Klik “Tampilkan di website” di kanan bawah.",
        }
      : {
          nada: "oranye",
          singkat: "Draf",
          judul: "Draf, belum tampil di website",
          teks: "Isian wajib sudah lengkap. Klik “Tampilkan di website” di kanan bawah.",
        };
  }
  if (!x.adaTerbit) {
    return {
      nada: "abu",
      singkat: "Baru",
      judul: "Belum ada isinya",
      teks: "Mulai mengisi, dan semuanya tersimpan sendiri sebagai draf.",
    };
  }
  if (x.tahap === "mengirim") {
    return { nada: "biru", singkat: "Mengirim…", judul: "Sedang dikirim ke website…", teks: "Biasanya beberapa detik." };
  }
  if (x.tahap === "tertunda") {
    return {
      nada: "oranye",
      singkat: "Menyusul",
      judul: "Tersimpan, tetapi website belum diperbarui",
      teks: "Tidak perlu mengulang. Website menyusul sendiri paling lama 5 menit.",
    };
  }
  if (!x.dijual) {
    return {
      nada: "abu",
      singkat: "Disembunyikan",
      judul: "Disembunyikan dari website",
      teks: "Pelanggan tidak melihat produk ini di katalog. Nyalakan “Dijual di website” untuk menampilkannya.",
    };
  }
  return {
    nada: "hijau",
    singkat: "Di website",
    judul: x.tahap === "tampil" ? "Berhasil, sudah tampil di website" : "Sudah tampil di website",
    teks: "Yang dilihat pelanggan sama dengan isian di bawah ini.",
  };
}

/** Halaman tempat konten ini tampil. */
export function alamatKonten(tipe: string, slug: string | undefined): string | null {
  if (tipe === "beranda") return "/";
  if (!slug) return null;
  return tipe === "category" ? `/katalog?kategori=${slug}` : `/katalog/${slug}`;
}
