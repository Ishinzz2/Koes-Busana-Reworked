// Aturan ukuran: titik ukur badan, angka dasar S/M/L, dan cara pelanggan
// menentukan ukuran. Modul murni: dipakai klien, server, dan tes.

export type TitikUkur = { nama: string; contoh: string; cara: string };

/** Semua titik ukur yang dikenal, berurutan dari atas badan ke bawah. */
export const TITIK_UKUR: TitikUkur[] = [
  { nama: "Tinggi badan", contoh: "165 cm", cara: "Berdiri tegak tanpa alas kaki, dari lantai sampai puncak kepala." },
  { nama: "Lingkar leher", contoh: "38 cm", cara: "Lingkarkan di pangkal leher, sisakan ruang satu jari." },
  { nama: "Lebar bahu", contoh: "44 cm", cara: "Dari ujung bahu kiri ke kanan, melintasi punggung." },
  { nama: "Lebar muka", contoh: "33 cm", cara: "Di depan dada, sekitar 5 cm di bawah lekuk leher, dari batas lengan kiri ke kanan." },
  { nama: "Lebar punggung", contoh: "35 cm", cara: "Di punggung, sekitar 9 cm di bawah tulang leher, dari batas lengan kiri ke kanan." },
  { nama: "Tinggi dada", contoh: "15 cm", cara: "Dari titik tengah antara kedua puncak dada tegak lurus ke garis pinggang." },
  { nama: "Lingkar dada", contoh: "96 cm", cara: "Lingkarkan pita di bagian terbesar dada, sejajar lantai." },
  { nama: "Lingkar pinggang", contoh: "82 cm", cara: "Ukur di titik tersempit, biasanya sedikit di atas pusar." },
  { nama: "Lingkar pinggul", contoh: "98 cm", cara: "Lingkarkan di bagian terbesar pinggul, kaki rapat." },
  { nama: "Tinggi panggul", contoh: "20 cm", cara: "Di sisi badan, dari pinggang turun sampai garis pinggul terbesar." },
  { nama: "Panjang punggung", contoh: "38 cm", cara: "Dari tulang leher belakang yang menonjol lurus ke pinggang." },
  { nama: "Panjang badan", contoh: "72 cm", cara: "Dari titik bahu tertinggi sampai pinggul atau panjang yang diinginkan." },
  { nama: "Panjang gaun", contoh: "130 cm", cara: "Dari titik bahu tertinggi sampai batas bawah gaun yang diinginkan." },
  { nama: "Lingkar kerung lengan", contoh: "44 cm", cara: "Lingkarkan melewati ujung bahu dan ketiak, sisakan ruang dua jari." },
  { nama: "Panjang lengan", contoh: "60 cm", cara: "Dari ujung bahu sampai pergelangan, lengan lurus ke bawah." },
  { nama: "Lingkar lengan atas", contoh: "32 cm", cara: "Lingkarkan di bagian terbesar lengan atas, otot rileks." },
  { nama: "Lingkar pergelangan tangan", contoh: "17 cm", cara: "Lingkarkan tepat di tulang pergelangan." },
  { nama: "Panjang rok", contoh: "70 cm", cara: "Di sisi badan, dari pinggang sampai batas bawah rok yang diinginkan." },
  { nama: "Panjang celana", contoh: "98 cm", cara: "Dari pinggang sampai mata kaki, tanpa sepatu." },
  { nama: "Lingkar paha", contoh: "56 cm", cara: "Lingkarkan di bagian terbesar paha, berdiri santai." },
  { nama: "Lingkar lutut", contoh: "40 cm", cara: "Lingkarkan tepat di tempurung lutut, kaki lurus." },
  { nama: "Lingkar kaki celana", contoh: "36 cm", cara: "Lebar lubang kaki yang diinginkan. Paling mudah diukur dari celana yang pas." },
  { nama: "Tinggi pesak", contoh: "27 cm", cara: "Duduk tegak, dari pinggang sampai permukaan kursi di sisi badan." },
  { nama: "Lingkar pesak", contoh: "68 cm", cara: "Dari pinggang depan lewat selangkangan sampai pinggang belakang." },
];

export const NAMA_UKURAN = TITIK_UKUR.map((t) => t.nama);

// ---------------------------------------------------------------------------
// Ukuran wajib per jenis pakaian
// ---------------------------------------------------------------------------

/**
 * Jenis pakaian dari sudut pandang pola. Disimpan di produk (`kelompokUkuran`) dan
 * disalin ke item pesanan, jadi mengubah produk tidak mengubah pesanan lama.
 */
export const KELOMPOK_UKURAN = [
  "atasan",
  "rok",
  "celana",
  "terusan",
  "kebaya",
  "setelan-celana",
  "setelan-rok",
] as const;
export type KelompokUkuran = (typeof KELOMPOK_UKURAN)[number];

export const labelKelompok: Record<KelompokUkuran, string> = {
  atasan: "Atasan / baju",
  rok: "Rok",
  celana: "Celana",
  terusan: "Dress / gamis",
  kebaya: "Kebaya lengkap (atasan dan rok)",
  "setelan-celana": "Setelan atasan dan celana",
  "setelan-rok": "Setelan atasan dan rok",
};

// Disusun dari ukuran yang dipakai sistem pola Aldrich, Charmant, dan Soen, lalu
// dibatasi pada titik yang masih bisa diukur sendiri di rumah.
const BADAN_ATAS = [
  "Lingkar leher",
  "Lebar bahu",
  "Lingkar dada",
  "Lingkar pinggang",
  "Lingkar pinggul",
  "Panjang punggung",
  "Lingkar kerung lengan",
  "Panjang lengan",
  "Lingkar lengan atas",
  "Lingkar pergelangan tangan",
];
const ROK = ["Lingkar pinggang", "Lingkar pinggul", "Tinggi panggul", "Panjang rok"];
const CELANA = [
  "Lingkar pinggang",
  "Lingkar pinggul",
  "Tinggi pesak",
  "Lingkar pesak",
  "Lingkar paha",
  "Lingkar lutut",
  "Lingkar kaki celana",
  "Panjang celana",
];
const ATASAN_LENGKAP = [...BADAN_ATAS, "Panjang badan"];

const WAJIB: Record<KelompokUkuran, string[]> = {
  atasan: ATASAN_LENGKAP,
  rok: ROK,
  celana: CELANA,
  terusan: [...BADAN_ATAS, "Tinggi panggul", "Panjang gaun"],
  // Kebaya mengikuti bentuk badan, jadi butuh lebar dan tinggi dada.
  kebaya: [...ATASAN_LENGKAP, "Lebar muka", "Lebar punggung", "Tinggi dada", ...ROK],
  "setelan-celana": [...ATASAN_LENGKAP, ...CELANA],
  "setelan-rok": [...ATASAN_LENGKAP, ...ROK],
};

/** Titik yang wajib diisi untuk gabungan beberapa pakaian, berurutan dari atas badan ke bawah. */
export function titikWajib(kelompok: KelompokUkuran[]): string[] {
  const perlu = new Set(kelompok.flatMap((k) => WAJIB[k]));
  return NAMA_UKURAN.filter((n) => perlu.has(n));
}

export const titikKurang = (kelompok: KelompokUkuran[], ukuran: { namaUkuran: string }[]) =>
  titikWajib(kelompok).filter((n) => !ukuran.some((u) => u.namaUkuran === n));

/** Kelompok pakaian yang memakai sebuah titik ukur, untuk halaman panduan. */
export const pemakaiTitik = (nama: string) => KELOMPOK_UKURAN.filter((k) => WAJIB[k].includes(nama));

const dikenal = (k: string | null | undefined): k is KelompokUkuran =>
  (KELOMPOK_UKURAN as readonly (string | null | undefined)[]).includes(k);

/**
 * Kelompok sebuah produk. Produk dan pesanan lama belum menyimpannya, jadi ditebak
 * dari jenis atau namanya; bila ragu dipakai yang paling lengkap supaya penjahit
 * tidak kekurangan ukuran.
 */
export function kelompokDari({
  kelompokUkuran,
  jenis,
}: {
  kelompokUkuran?: string | null;
  jenis?: string | null;
}): KelompokUkuran {
  if (dikenal(kelompokUkuran)) return kelompokUkuran;
  const j = (jenis ?? "").toLowerCase();
  const ada = (pola: RegExp) => pola.test(j);
  const rok = ada(/\b(rok|skirt)\b/);
  if (ada(/kebaya/)) return "kebaya";
  if (ada(/setelan|seragam|\bjas\b|\bset\b/)) return rok ? "setelan-rok" : "setelan-celana";
  if (ada(/dress|gaun|gamis|terusan|abaya|jubah/)) return "terusan";
  if (ada(/celana|kulot/)) return "celana";
  if (rok) return "rok";
  if (ada(/kemeja|jaket|blus|atasan|kaos|baju|tunik|blazer|rompi|koko|batik|outer|polo|beskap|cardigan/)) return "atasan";
  return "setelan-celana";
}

// ---------------------------------------------------------------------------
// Angka dasar ukuran standar
// ---------------------------------------------------------------------------

/** Angka badan (cm) untuk satu label ukuran, misalnya M. */
export type AngkaUkuran = { namaUkuran: string; nilai: number };
export type BarisTabelUkuran = { ukuran: string; angka: AngkaUkuran[] };

export const KOLOM_DASAR = [
  "Lebar bahu",
  "Lingkar dada",
  "Lingkar pinggang",
  "Lingkar pinggul",
  "Panjang badan",
  "Panjang lengan",
  "Panjang celana",
];


export const KATEGORI_DASAR = ["pria", "wanita", "anak"] as const;
export const LABEL_DASAR = ["S", "M", "L", "XL", "XXL"] as const;
/** Angka per kategori dan label, berurutan menurut `KOLOM_DASAR`. */
export type AngkaDasar = Record<(typeof KATEGORI_DASAR)[number], Record<string, number[]>>;

// Angka awal yang umum dipakai. Admin bisa menggantinya di /admin/pengaturan, atau
// per produk di /admin/produk.
export const ANGKA_DASAR: AngkaDasar = {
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

const ATASAN = KOLOM_DASAR.slice(0, 6).filter((k) => k !== "Lingkar pinggul");

/** Kolom tabel S/M/L per kelompok, supaya tabel tetap ringkas. */
const KOLOM_KELOMPOK: Record<KelompokUkuran, string[]> = {
  atasan: ATASAN,
  rok: ["Lingkar pinggang", "Lingkar pinggul"],
  celana: ["Lingkar pinggang", "Lingkar pinggul", "Panjang celana"],
  terusan: KOLOM_DASAR.slice(0, 6),
  kebaya: KOLOM_DASAR.slice(0, 6),
  "setelan-celana": KOLOM_DASAR,
  "setelan-rok": KOLOM_DASAR.slice(0, 6),
};

type SumberTabel = {
  sizes: string[];
  jenis?: string | null;
  kelompokUkuran?: string | null;
  kategoriSlug?: string | null;
  /** Angka yang disimpan admin; mengalahkan angka bawaan untuk label yang sama. */
  tabelUkuran?: BarisTabelUkuran[] | null;
};

/** Angka tiap ukuran sebuah produk: isian admin dulu, lalu angka bawaan. */
export function tabelUkuranProduk(
  { sizes, jenis, kelompokUkuran, kategoriSlug, tabelUkuran }: SumberTabel,
  angkaDasar: AngkaDasar = ANGKA_DASAR
): BarisTabelUkuran[] {
  const dasar = angkaDasar[kategoriSlug === "wanita" || kategoriSlug === "anak" ? kategoriSlug : "pria"];
  const kolom = KOLOM_KELOMPOK[kelompokDari({ kelompokUkuran, jenis })];
  return sizes.map((ukuran) => {
    const milikAdmin = tabelUkuran?.find((b) => b.ukuran === ukuran)?.angka;
    if (milikAdmin?.length) return { ukuran, angka: milikAdmin };
    const angka = dasar[ukuran.toUpperCase()];
    return {
      ukuran,
      angka: angka ? kolom.map((k) => ({ namaUkuran: k, nilai: angka[KOLOM_DASAR.indexOf(k)] })) : [],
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
