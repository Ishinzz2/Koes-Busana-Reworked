// Aturan ukuran: titik ukur badan, angka dasar S/M/L, dan cara pelanggan
// menentukan ukuran. Modul murni: dipakai klien, server, dan tes.

export type TitikUkur = { nama: string; contoh: string; cara: string };

/** Semua titik ukur yang ditampilkan sejak awal di setiap form ukuran badan. */
export const TITIK_UKUR: TitikUkur[] = [
  { nama: "Tinggi badan", contoh: "165 cm", cara: "Berdiri tegak tanpa alas kaki, dari lantai sampai puncak kepala." },
  { nama: "Lingkar leher", contoh: "38 cm", cara: "Lingkarkan di pangkal leher, sisakan ruang satu jari." },
  { nama: "Lebar bahu", contoh: "44 cm", cara: "Dari ujung bahu kiri ke kanan, melintasi punggung." },
  { nama: "Lingkar dada", contoh: "96 cm", cara: "Lingkarkan pita di bagian terbesar dada, sejajar lantai." },
  { nama: "Lingkar pinggang", contoh: "82 cm", cara: "Ukur di titik tersempit, biasanya sedikit di atas pusar." },
  { nama: "Lingkar pinggul", contoh: "98 cm", cara: "Lingkarkan di bagian terbesar pinggul, kaki rapat." },
  { nama: "Panjang badan", contoh: "72 cm", cara: "Dari titik bahu tertinggi sampai pinggul atau panjang yang diinginkan." },
  { nama: "Panjang lengan", contoh: "60 cm", cara: "Dari ujung bahu sampai pergelangan, lengan lurus ke bawah." },
  { nama: "Lingkar lengan atas", contoh: "32 cm", cara: "Lingkarkan di bagian terbesar lengan atas, otot rileks." },
  { nama: "Lingkar pergelangan tangan", contoh: "17 cm", cara: "Lingkarkan tepat di tulang pergelangan." },
  { nama: "Panjang celana", contoh: "98 cm", cara: "Dari pinggang sampai mata kaki, tanpa sepatu." },
  { nama: "Lingkar paha", contoh: "56 cm", cara: "Lingkarkan di bagian terbesar paha, berdiri santai." },
  { nama: "Tinggi pesak", contoh: "27 cm", cara: "Duduk tegak, dari pinggang sampai permukaan kursi di sisi badan." },
];

export const NAMA_UKURAN = TITIK_UKUR.map((t) => t.nama);

/** Titik yang paling menentukan pola; diingatkan bila masih kosong. */
export const TITIK_UTAMA = ["Lebar bahu", "Lingkar dada", "Lingkar pinggang", "Lingkar pinggul"];

// ---------------------------------------------------------------------------
// Angka dasar ukuran standar
// ---------------------------------------------------------------------------

/** Angka badan (cm) untuk satu label ukuran, misalnya M. */
export type AngkaUkuran = { namaUkuran: string; nilai: number };
export type BarisTabelUkuran = { ukuran: string; angka: AngkaUkuran[] };

const KOLOM = [
  "Lebar bahu",
  "Lingkar dada",
  "Lingkar pinggang",
  "Lingkar pinggul",
  "Panjang badan",
  "Panjang lengan",
  "Panjang celana",
];

// Angka awal yang umum dipakai. Penjahit bisa menggantinya per produk di panel admin.
const DASAR: Record<"pria" | "wanita" | "anak", Record<string, number[]>> = {
  pria: {
    S: [42, 92, 76, 92, 68, 58, 96],
    M: [44, 96, 80, 96, 70, 60, 98],
    L: [46, 102, 86, 102, 72, 61, 100],
    XL: [48, 108, 92, 108, 74, 62, 102],
    XXL: [50, 114, 98, 114, 76, 63, 104],
  },
  wanita: {
    S: [36, 84, 66, 90, 60, 54, 92],
    M: [38, 88, 70, 94, 62, 55, 94],
    L: [40, 94, 76, 100, 64, 56, 96],
    XL: [42, 100, 82, 106, 66, 57, 98],
    XXL: [44, 106, 88, 112, 68, 58, 100],
  },
  anak: {
    S: [28, 60, 54, 62, 42, 36, 58],
    M: [31, 66, 58, 68, 47, 42, 68],
    L: [34, 72, 62, 74, 52, 47, 77],
    XL: [36, 78, 66, 80, 56, 51, 84],
    XXL: [38, 84, 70, 86, 60, 54, 90],
  },
};

const ATASAN = KOLOM.slice(0, 6).filter((k) => k !== "Lingkar pinggul");
const BAWAHAN = ["Lingkar pinggang", "Lingkar pinggul", "Panjang celana"];

/** Titik ukur yang relevan untuk jenis busana, supaya tabel tetap ringkas. */
function kolomUntuk(jenis: string | null | undefined): string[] {
  const j = (jenis ?? "").toLowerCase();
  if (/celana|rok|kulot/.test(j)) return BAWAHAN;
  if (/kemeja|jaket|blus|atasan|kaos/.test(j)) return ATASAN;
  if (/dress|gaun|gamis/.test(j)) return KOLOM.slice(0, 6);
  return KOLOM;
}

type SumberTabel = {
  sizes: string[];
  jenis?: string | null;
  kategoriSlug?: string | null;
  /** Angka yang disimpan admin; mengalahkan angka bawaan untuk label yang sama. */
  tabelUkuran?: BarisTabelUkuran[] | null;
};

/** Angka tiap ukuran sebuah produk: isian admin dulu, lalu angka bawaan. */
export function tabelUkuranProduk({ sizes, jenis, kategoriSlug, tabelUkuran }: SumberTabel): BarisTabelUkuran[] {
  const dasar = DASAR[kategoriSlug === "wanita" || kategoriSlug === "anak" ? kategoriSlug : "pria"];
  const kolom = kolomUntuk(jenis);
  return sizes.map((ukuran) => {
    const milikAdmin = tabelUkuran?.find((b) => b.ukuran === ukuran)?.angka;
    if (milikAdmin?.length) return { ukuran, angka: milikAdmin };
    const angka = dasar[ukuran.toUpperCase()];
    return {
      ukuran,
      angka: angka ? kolom.map((k) => ({ namaUkuran: k, nilai: angka[KOLOM.indexOf(k)] })) : [],
    };
  });
}

/** "Lingkar dada 96 · Lebar bahu 44 cm" */
export const ringkasAngka = (angka: AngkaUkuran[]) =>
  angka.length > 0
    ? `${angka.map((a) => `${a.namaUkuran} ${a.nilai.toLocaleString("id-ID")}`).join(" · ")} cm`
    : "";

// ---------------------------------------------------------------------------
// Cara menentukan ukuran
// ---------------------------------------------------------------------------

/**
 * Satu pesanan memakai tepat satu cara, jadi label S/M/L tidak pernah bertabrakan
 * dengan ukuran badan:
 * - standar: label S/M/L dengan angka dari tabel produk
 * - badan: angka badan diisi pelanggan
 * - ditempat: diukur penjahit pada jadwal yang dipilih
 */
export const CARA_UKUR = ["standar", "badan", "ditempat"] as const;
export type CaraUkur = (typeof CARA_UKUR)[number];
export type JadwalUkur = { tanggal: string; jam: string };

export const labelCaraUkur: Record<CaraUkur, string> = {
  standar: "Ukuran standar",
  badan: "Ukuran badan sendiri",
  ditempat: "Diukur di tempat jahit",
};

/** Jam kedatangan, di dalam jam layanan 09.00–17.00. */
export const JAM_UKUR = ["09.00", "10.00", "11.00", "13.00", "14.00", "15.00", "16.00"];
export const MAKS_HARI_UKUR = 30;

export function geserTanggal(tanggal: string, hari: number): string {
  const d = new Date(`${tanggal}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + hari);
  return d.toISOString().slice(0, 10);
}

/** Null bila jadwal bisa dipakai. `hariIni` memakai tanggal WIB. */
export function galatJadwalUkur(jadwal: JadwalUkur, hariIni: string): string | null {
  const { tanggal, jam } = jadwal;
  const d = new Date(`${tanggal}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || Number.isNaN(d.getTime())) return "Pilih tanggal pengukuran.";
  if (tanggal <= hariIni) return "Pilih tanggal mulai besok.";
  if (tanggal > geserTanggal(hariIni, MAKS_HARI_UKUR)) return `Pilih tanggal dalam ${MAKS_HARI_UKUR} hari ke depan.`;
  if (d.getUTCDay() === 0) return "Tempat jahit tutup hari Minggu. Pilih hari Senin sampai Sabtu.";
  if (!JAM_UKUR.includes(jam)) return "Pilih jam kedatangan.";
  return null;
}
