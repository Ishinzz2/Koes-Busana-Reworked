// Perhitungan laporan penjualan. Modul murni: tanpa database, jadi bisa diuji.

export type PesananLaporan = {
  _id: string;
  nomorPesanan: string;
  namaPemesan: string;
  /** Tanggal serah terima (ISO). Penjualan diakui saat barang diserahkan. */
  tanggalSerah: string;
  totalHarga: number;
  ongkir: number;
  items: { nama: string; jumlah: number }[];
  /** Bahan yang dipakai pesanan ini, dari mutasi stok "pemakaian". */
  bahan: { jumlah: number; hargaPerSatuan: number }[];
};

export type PembayaranLaporan = { metode: string; jumlah: number };
export type PengeluaranLaporan = { _id: string; tanggal: string; kategori: string; jumlah: number; catatan?: string | null };

export type DataLaporan = {
  selesai: PesananLaporan[];
  /** Pembayaran yang diterima dalam periode (kas masuk). */
  kasMasuk: PembayaranLaporan[];
  /** Dana yang dikembalikan ke pelanggan dalam periode. */
  dikembalikan: number;
  pengeluaran: PengeluaranLaporan[];
  pesananBaru: number;
  dibatalkan: number;
  /** Sisa tagihan semua pesanan aktif saat laporan dibuat. */
  piutang: number;
};

const bulat = (n: number) => Math.round(n);
const persen = (bagian: number, utuh: number) => (utuh > 0 ? Math.round((bagian / utuh) * 1000) / 10 : 0);

export function hppPesanan(p: Pick<PesananLaporan, "bahan">) {
  return bulat(p.bahan.reduce((n, b) => n + b.jumlah * b.hargaPerSatuan, 0));
}

export function hitungLaporan(d: DataLaporan) {
  const penjualan = d.selesai.reduce((n, p) => n + p.totalHarga, 0);
  const ongkir = d.selesai.reduce((n, p) => n + p.ongkir, 0);
  const hpp = d.selesai.reduce((n, p) => n + hppPesanan(p), 0);
  const labaKotor = penjualan - hpp;
  const bebanOperasional = d.pengeluaran.reduce((n, e) => n + e.jumlah, 0);
  const labaBersih = labaKotor - bebanOperasional;

  const kasMasuk = d.kasMasuk.reduce((n, b) => n + b.jumlah, 0);

  const perMetode = new Map<string, number>();
  for (const b of d.kasMasuk) perMetode.set(b.metode, (perMetode.get(b.metode) ?? 0) + b.jumlah);

  const perKategori = new Map<string, number>();
  for (const e of d.pengeluaran) perKategori.set(e.kategori, (perKategori.get(e.kategori) ?? 0) + e.jumlah);

  const perProduk = new Map<string, number>();
  for (const p of d.selesai) for (const i of p.items) perProduk.set(i.nama, (perProduk.get(i.nama) ?? 0) + i.jumlah);

  return {
    penjualan,
    ongkir,
    pendapatanKotor: penjualan + ongkir,
    hpp,
    labaKotor,
    marginKotor: persen(labaKotor, penjualan),
    bebanOperasional,
    labaBersih,
    marginBersih: persen(labaBersih, penjualan),
    jumlahSelesai: d.selesai.length,
    rataRataPesanan: d.selesai.length > 0 ? bulat(penjualan / d.selesai.length) : 0,
    potongTerjual: d.selesai.reduce((n, p) => n + p.items.reduce((m, i) => m + i.jumlah, 0), 0),
    kasMasuk,
    dikembalikan: d.dikembalikan,
    /** Kas dari pelanggan setelah dikurangi pengembalian. */
    kasBersih: kasMasuk - d.dikembalikan,
    kasPerMetode: [...perMetode].map(([metode, jumlah]) => ({ metode, jumlah })).sort((a, b) => b.jumlah - a.jumlah),
    pengeluaranPerKategori: [...perKategori]
      .map(([kategori, jumlah]) => ({ kategori, jumlah }))
      .sort((a, b) => b.jumlah - a.jumlah),
    produkTerlaris: [...perProduk]
      .map(([nama, jumlah]) => ({ nama, jumlah }))
      .sort((a, b) => b.jumlah - a.jumlah)
      .slice(0, 5),
    pesananBaru: d.pesananBaru,
    dibatalkan: d.dibatalkan,
    piutang: d.piutang,
    /** Pesanan selesai tanpa catatan bahan atau dengan harga bahan 0: HPP-nya mungkin kurang. */
    hppBelumLengkap: d.selesai.filter((p) => p.bahan.length === 0 || p.bahan.some((b) => b.hargaPerSatuan <= 0))
      .length,
  };
}

export type HasilLaporan = ReturnType<typeof hitungLaporan>;

const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

/** Periode laporan dari query string; bawaan bulan berjalan (WIB). */
export function bacaPeriode(dari: unknown, sampai: unknown, hariIni: string): { dari: string; sampai: string } {
  const awalBulan = `${hariIni.slice(0, 8)}01`;
  const d = typeof dari === "string" && POLA_TANGGAL.test(dari) ? dari : awalBulan;
  const s = typeof sampai === "string" && POLA_TANGGAL.test(sampai) ? sampai : hariIni;
  return d <= s ? { dari: d, sampai: s } : { dari: s, sampai: d };
}

/** Batas waktu ISO untuk kueri: awal hari `dari` sampai akhir hari `sampai`, WIB. */
export function rentangIso(periode: { dari: string; sampai: string }) {
  return {
    mulai: new Date(`${periode.dari}T00:00:00+07:00`).toISOString(),
    akhir: new Date(`${periode.sampai}T23:59:59.999+07:00`).toISOString(),
  };
}
