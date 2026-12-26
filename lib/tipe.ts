// Bentuk data pesanan yang dipakai bersama oleh server dan komponen klien.

import type { DesainCustom } from "@/lib/desain";
import type { Pengembalian } from "@/lib/pengembalian";
import type { CaraUkur, JadwalUkur } from "@/lib/ukuran";

export type JenisBayar = "dp" | "pelunasan" | "penuh";
export type MetodeBayar = "transfer" | "qris" | "gopay" | "tunai";
export type StatusVerifikasi = "pending" | "valid" | "ditolak" | "kedaluwarsa";
export type StatusBayar =
  | "menunggu_harga"
  | "belum_bayar"
  | "kurang_dp"
  | "dp_terbayar"
  | "lunas"
  | "lebih";

export type RencanaBayar = {
  metode: "qris" | "transfer" | "butik";
  skema: "dp" | "penuh";
};

export type Alamat = {
  jalan: string;
  patokan?: string | null;
  kecamatan: string;
  kota: string;
  provinsi: string;
  kodePos: string;
};

export type Ukuran = { namaUkuran: string; nilai: number; satuan: string };

export type ItemPesanan = {
  _id: string;
  namaProdukSnapshot: string;
  slugSnapshot?: string | null;
  kategoriSnapshot?: string | null;
  /** Kosong pada pesanan lama; pakai `kelompokDari` dengan nama produk. */
  kelompokUkuranSnapshot?: string | null;
  ukuran?: string | null;
  warna?: string | null;
  jumlah: number;
  hargaSatuan: number;
  measurements: (Ukuran & { _id: string })[];
};

export type Pembayaran = {
  _id: string;
  jenis: JenisBayar;
  metode: MetodeBayar;
  jumlah: number;
  statusVerifikasi: StatusVerifikasi;
  adaBukti: boolean;
  midtransUrl?: string | null;
  alasanTolak?: string | null;
  catatanPelanggan?: string | null;
  dibayarAt: string;
  /** Batas bayar QRIS dan GoPay saat pembayaran dimulai. Kosong pada data lama. */
  batasMenit?: number | null;
  diverifikasiAt?: string | null;
};

export type Revisi = {
  _id: string;
  deskripsi: string;
  status: "diajukan" | "disetujui" | "ditolak" | "selesai";
  diajukanOleh: string;
  createdAt: string;
  /** Urutan lampiran menentukan alamat gambarnya: /api/revisi/{_id}/lampiran/{urutan}. */
  lampiran: Lampiran[];
};

/** Berkas foto tidak disertakan; dibuka lewat route privat menurut urutannya. */
export type Lampiran = { _key: string; catatan: string | null };

export type Tagihan = {
  nomorInvoice: string;
  totalTagihan: number;
  /** Persentase saat tagihan terbit; tidak ikut berubah dengan pengaturan. */
  dpPersen: number;
  jumlahDP: number;
  jumlahDibayar: number;
  /** Uang yang sudah dikembalikan ke pelanggan. */
  jumlahDikembalikan: number;
  sisaTagihan: number;
  statusBayar: StatusBayar;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type DetailPesanan = {
  _id: string;
  nomorPesanan: string;
  tanggalPesan: string;
  /** Tenggat admin menangani pesanan. Kosong pada pesanan lama dan buatan admin. */
  batasTanganiAt?: string | null;
  ditanganiAt?: string | null;
  dibatalkanOtomatisAt?: string | null;
  deadline?: string | null;
  status: string;
  statusPembayaran: StatusBayar;
  namaPemesan: string;
  noWhatsapp: string;
  pengambilan: "ambil" | "kirim";
  alamatKirim?: Alamat | null;
  alamatPenagihan?: Alamat | null;
  /** Pilihan pelanggan saat memesan; bisa diganti saat benar-benar membayar. */
  rencanaBayar?: RencanaBayar | null;
  /** Kosong pada pesanan lama, sebelum cara ukur dicatat. */
  caraUkur?: CaraUkur | null;
  jadwalUkur?: JadwalUkur | null;
  /** Hanya terisi pada pesanan lama; sekarang ongkir tidak ditagih di sini. */
  ongkir: number;
  totalHarga: number;
  hargaDikonfirmasiAt?: string | null;
  kesepakatanCustom?: string | null;
  /** Hanya pada pesanan desain custom. */
  desain?: (DesainCustom & { referensi: Lampiran[] }) | null;
  stokTerpotong?: boolean | null;
  userId: string;
  email?: string | null;
  items: ItemPesanan[];
  statusHistory: {
    _id: string;
    status: string;
    catatan?: string | null;
    changedAt: string;
    /** Dicatat sistem, bukan admin. */
    otomatis?: boolean | null;
  }[];
  payments: Pembayaran[];
  pengembalian: Pengembalian[];
  revisions: Revisi[];
  handover?: {
    metode: string;
    kurir?: string | null;
    nomorResi?: string | null;
    tanggalSerah: string;
  } | null;
  invoice?: Tagihan | null;
};
