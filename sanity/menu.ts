import type { StructureResolver } from "sanity/structure";
import { apiVersion } from "./lib/konfigurasi";
import { tipePublik } from "./lib/privat";

/**
 * Menu Studio. Hanya katalog yang bisa diubah; data lain bisa dilihat saja supaya
 * aturan status, stok, dan invoice di panel admin tidak terlewati.
 *
 * `authToken` sengaja tidak ada: isinya hanya hash token masuk.
 */
type DaftarMenu = [tipe: string, judul: string, saring?: { id: string; groq: string }];

export const KELOMPOK_MENU: { id: string; judul: string; tipe: DaftarMenu[] }[] = [
  {
    id: "katalog",
    judul: "Katalog",
    tipe: [
      ["product", "Produk"],
      ["category", "Kategori"],
    ],
  },
  {
    id: "stok",
    judul: "Stok",
    tipe: [
      ["material", "Bahan"],
      ["materialRequirement", "Kebutuhan bahan"],
      ["stockMutation", "Mutasi stok"],
    ],
  },
  {
    id: "pesanan",
    judul: "Pesanan",
    tipe: [
      ["order", "Pesanan"],
      ["orderItem", "Item pesanan"],
      ["orderMeasurement", "Ukuran pesanan"],
      ["statusHistory", "Riwayat status"],
      ["revision", "Revisi"],
      ["handover", "Serah terima"],
    ],
  },
  {
    id: "keuangan",
    judul: "Keuangan",
    tipe: [
      ["invoice", "Invoice"],
      ["payment", "Pembayaran"],
      ["paymentAllocation", "Alokasi pembayaran"],
      ["pengembalian", "Pengembalian dana"],
      ["expense", "Pengeluaran"],
    ],
  },
  {
    id: "lainnya",
    judul: "Akun dan lainnya",
    tipe: [
      ["user", "Admin", { id: "admin", groq: 'role == "admin"' }],
      ["user", "Pelanggan", { id: "pelanggan", groq: 'role != "admin"' }],
      ["sizeProfile", "Profil ukuran"],
      ["wishes", "Wishlist"],
      ["notification", "Notifikasi"],
      ["pengaturan", "Pengaturan toko"],
      ["orderCounter", "Penghitung nomor pesanan"],
    ],
  },
];

export const menuStudio: StructureResolver = (S) =>
  S.list()
    .title("Data")
    .items(
      KELOMPOK_MENU.map(({ id, judul, tipe }) =>
        S.listItem()
          .id(id)
          .title(judul)
          .child(
            S.list()
              .id(id)
              .title(judul)
              .items(
                tipe.map(([nama, judulTipe, saring]) => {
                  const daftar = saring
                    ? S.documentList()
                        .id(saring.id)
                        .title(judulTipe)
                        .schemaType(nama)
                        .filter(`_type == $tipe && ${saring.groq}`)
                        .params({ tipe: nama })
                        .apiVersion(apiVersion)
                    : S.documentTypeList(nama).title(judulTipe);
                  return S.listItem()
                    .id(saring?.id ?? nama)
                    .title(judulTipe)
                    .schemaType(nama)
                    .child(
                      tipePublik(nama)
                        ? daftar
                        : daftar
                            .defaultOrdering([{ field: "_createdAt", direction: "desc" }])
                            .initialValueTemplates([])
                    );
                })
              )
          )
      )
    );
