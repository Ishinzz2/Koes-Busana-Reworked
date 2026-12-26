import type { ComponentType } from "react";
import {
  Banknote,
  ClipboardList,
  Package,
  Settings,
  Shirt,
  TriangleAlert,
  Users,
} from "lucide-react";
import type { ListItemBuilder, StructureBuilder, StructureResolver } from "sanity/structure";
import { apiVersion } from "./lib/konfigurasi";
import { tipePublik } from "./lib/privat";
import { ID_BERANDA } from "./schemaTypes/beranda";

/**
 * Menu Studio. Hanya katalog yang bisa diubah; data lain bisa dilihat saja supaya
 * aturan status, stok, dan invoice di panel admin tidak terlewati.
 *
 * Disusun menurut pertanyaan admin, bukan menurut tabel: pesanan dipisah per tahap,
 * dan rinciannya (item, ukuran, pembayaran) dibuka dari pesanannya langsung.
 *
 * `authToken` sengaja tidak ada: isinya hanya hash token masuk.
 */
type Daftar = {
  id: string;
  judul: string;
  tipe: string;
  /** Syarat GROQ tambahan. `$id` berisi dokumen induk bila daftar ini adalah rincian. */
  saring?: string;
  /** ID dokumen bila datanya hanya satu; dibuka langsung tanpa daftar. */
  tunggal?: string;
  /** Daftar yang terbuka saat salah satu dokumennya dipilih. */
  rincian?: Daftar[];
};
type Kelompok = { id: string; judul: string; ikon: ComponentType; isi: (Daftar | "garis")[] };

const milikPesanan = "order._ref == $id";
const RINCIAN_PESANAN: Daftar[] = [
  { id: "item", judul: "Item yang dipesan", tipe: "orderItem", saring: milikPesanan },
  { id: "ukuran", judul: "Ukuran", tipe: "orderMeasurement", saring: "orderItem->order._ref == $id" },
  { id: "revisi", judul: "Revisi", tipe: "revision", saring: milikPesanan },
  { id: "invoice", judul: "Invoice", tipe: "invoice", saring: milikPesanan },
  { id: "pembayaran", judul: "Pembayaran", tipe: "payment", saring: milikPesanan },
  { id: "pengembalian", judul: "Pengembalian dana", tipe: "pengembalian", saring: milikPesanan },
  { id: "serah-terima", judul: "Serah terima", tipe: "handover", saring: milikPesanan },
  { id: "riwayat", judul: "Riwayat status", tipe: "statusHistory", saring: milikPesanan },
];
const RINCIAN_PELANGGAN: Daftar[] = [
  { id: "pesanan", judul: "Pesanan", tipe: "order", saring: "user._ref == $id", rincian: RINCIAN_PESANAN },
  { id: "ukuran", judul: "Profil ukuran", tipe: "sizeProfile", saring: "user._ref == $id" },
  { id: "wishlist", judul: "Wishlist", tipe: "wishes", saring: "user._ref == $id" },
];

const pesanan = (id: string, judul: string, saring?: string): Daftar => ({
  id,
  judul,
  tipe: "order",
  saring,
  rincian: RINCIAN_PESANAN,
});

export const MENU_STUDIO: Kelompok[] = [
  {
    id: "perhatian",
    judul: "Perlu perhatian",
    ikon: TriangleAlert,
    isi: [
      pesanan("belum-ditangani", "Pesanan belum ditangani", 'status == "baru" && !defined(ditanganiAt)'),
      {
        id: "bukti-menunggu",
        judul: "Bukti transfer menunggu",
        tipe: "payment",
        saring: 'metode == "transfer" && statusVerifikasi == "pending"',
      },
      { id: "revisi-baru", judul: "Revisi baru", tipe: "revision", saring: 'status == "diajukan"' },
      { id: "bahan-menipis", judul: "Bahan menipis", tipe: "material", saring: "stokSaatIni <= batasMinimum" },
    ],
  },
  {
    id: "pesanan",
    judul: "Pesanan",
    ikon: ClipboardList,
    isi: [
      pesanan("baru", "Baru masuk", 'status == "baru"'),
      pesanan("dikerjakan", "Sedang dikerjakan", 'status in ["dipotong", "dijahit", "finishing"]'),
      pesanan("siap", "Siap diambil atau dikirim", 'status == "siap"'),
      pesanan("selesai", "Selesai", 'status == "selesai"'),
      pesanan("dibatalkan", "Dibatalkan", 'status == "dibatalkan"'),
      "garis",
      pesanan("custom", "Desain custom", "defined(desain)"),
      pesanan("semua-pesanan", "Semua pesanan"),
    ],
  },
  {
    id: "katalog",
    judul: "Katalog dan beranda (bisa diubah)",
    ikon: Shirt,
    isi: [
      { id: "product", judul: "Semua produk", tipe: "product" },
      {
        id: "tidak-dijual",
        judul: "Produk tidak dijual",
        tipe: "product",
        saring: "isAvailable == false",
      },
      { id: "category", judul: "Kategori", tipe: "category" },
      "garis",
      { id: "beranda", judul: "Video dan gambar beranda", tipe: "beranda", tunggal: ID_BERANDA },
    ],
  },
  {
    id: "stok",
    judul: "Stok bahan",
    ikon: Package,
    isi: [
      { id: "bahan", judul: "Daftar bahan", tipe: "material" },
      { id: "mutasi", judul: "Keluar masuk stok", tipe: "stockMutation" },
      { id: "kebutuhan", judul: "Kebutuhan bahan per produk", tipe: "materialRequirement" },
    ],
  },
  {
    id: "keuangan",
    judul: "Keuangan",
    ikon: Banknote,
    isi: [
      { id: "belum-lunas", judul: "Invoice belum lunas", tipe: "invoice", saring: 'sisaTagihan > 0 && order->status != "dibatalkan"' },
      { id: "invoice", judul: "Semua invoice", tipe: "invoice" },
      { id: "pembayaran", judul: "Pembayaran masuk", tipe: "payment" },
      { id: "pengembalian", judul: "Pengembalian dana", tipe: "pengembalian" },
      { id: "pengeluaran", judul: "Pengeluaran", tipe: "expense" },
    ],
  },
  {
    id: "akun",
    judul: "Akun",
    ikon: Users,
    isi: [
      {
        id: "pelanggan",
        judul: "Pelanggan",
        tipe: "user",
        saring: 'role != "admin"',
        rincian: RINCIAN_PELANGGAN,
      },
      { id: "admin", judul: "Admin", tipe: "user", saring: 'role == "admin"' },
    ],
  },
  {
    id: "sistem",
    judul: "Sistem",
    ikon: Settings,
    isi: [
      { id: "pengaturan", judul: "Pengaturan toko", tipe: "pengaturan" },
      { id: "notifikasi", judul: "Email notifikasi", tipe: "notification" },
      { id: "alokasi", judul: "Pembagian pembayaran", tipe: "paymentAllocation" },
      { id: "penghitung", judul: "Penghitung nomor pesanan", tipe: "orderCounter" },
    ],
  },
];

/** Item menu untuk satu daftar dokumen; `induk` mengisi `$id` pada syaratnya. */
function itemDaftar(S: StructureBuilder, d: Daftar, induk?: string): ListItemBuilder {
  if (d.tunggal) {
    return S.listItem()
      .id(d.id)
      .title(d.judul)
      .schemaType(d.tipe)
      .child(S.document().schemaType(d.tipe).documentId(d.tunggal).title(d.judul));
  }
  let daftar = S.documentList()
    .id(d.id)
    .title(d.judul)
    .schemaType(d.tipe)
    .filter(d.saring ? `_type == $tipe && ${d.saring}` : "_type == $tipe")
    .params({ tipe: d.tipe, ...(induk && { id: induk }) })
    .apiVersion(apiVersion);
  // Dokumen katalog tetap memakai tombol buat dan urutan bawaan Studio.
  if (!tipePublik(d.tipe)) {
    daftar = daftar.defaultOrdering([{ field: "_createdAt", direction: "desc" }]).initialValueTemplates([]);
  }
  const { rincian } = d;
  if (rincian) {
    daftar = daftar.child((id) =>
      S.list()
        .id(id)
        .title("Rincian")
        .items([
          S.listItem()
            .id("data")
            .title(d.tipe === "user" ? "Data akun" : "Data pesanan")
            .schemaType(d.tipe)
            .child(S.document().schemaType(d.tipe).documentId(id)),
          S.divider(),
          ...rincian.map((r) => itemDaftar(S, r, id)),
        ])
    );
  }
  return S.listItem().id(d.id).title(d.judul).schemaType(d.tipe).child(daftar);
}

const itemKelompok = (S: StructureBuilder, k: Kelompok): ListItemBuilder =>
  S.listItem()
    .id(k.id)
    .title(k.judul)
    .icon(k.ikon)
    .child(
      S.list()
        .id(k.id)
        .title(k.judul)
        .items(k.isi.map((x) => (x === "garis" ? S.divider() : itemDaftar(S, x))))
    );

export const menuStudio: StructureResolver = (S) =>
  S.list()
    .id("menu")
    .title("Koes Busana")
    .items(MENU_STUDIO.map((k) => itemKelompok(S, k)));
