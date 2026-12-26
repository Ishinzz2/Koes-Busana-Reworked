import "server-only";
import { defineQuery } from "next-sanity";
import { sanityServerClient } from "@/sanity/lib/server";
import { idPrivat } from "@/sanity/lib/privat";
import { GalatApi } from "@/lib/api";
import { idInvoice, idMutasiPesanan, idPenghitung, rujuk } from "@/lib/kunci";
import { namaDesain, type DesainCustom, type RincianUkuran } from "@/lib/desain";
import { ambilInvoice } from "@/lib/invoice";
import { warnaProduk } from "@/lib/katalog";
import type { LampiranTersimpan } from "@/lib/lampiran";
import {
  bolehTransisi,
  butuhStok,
  pesanTransisiTidakSah,
  statusTerminal,
  type StatusPesanan,
} from "@/lib/order-status";
import {
  adaKonsultasi,
  dpTerpenuhi,
  jumlahDPDari,
  nomorInvoiceDari,
  statusBayarDari,
  sudahLunas,
} from "@/lib/tagihan";
import { tanggalWib } from "@/lib/format";
import { batasTanganiDari } from "@/lib/batas-tangani";
import { ambilPengaturan } from "@/lib/pengaturan-server";
import type { Alamat, RencanaBayar, Ukuran } from "@/lib/tipe";
import {
  kelompokDari,
  tabelUkuranProduk,
  titikKurang,
  type AngkaDasar,
  type BarisTabelUkuran,
  type CaraUkur,
  type JadwalUkur,
  type KelompokUkuran,
} from "@/lib/ukuran";

export type ItemMasukan = { productId: string; ukuran: string | null; warna?: string | null; jumlah: number };

/** Data yang sama untuk pesanan katalog dan desain custom. */
export type DataPesanan = {
  namaPemesan: string;
  noWhatsapp: string;
  pengambilan: "ambil" | "kirim";
  alamatKirim: Alamat | null;
  alamatPenagihan: Alamat | null;
  rencanaBayar: RencanaBayar | null;
  catatan: string | null;
  caraUkur: CaraUkur;
  /** Hanya untuk cara "badan". */
  ukuranBadan: Ukuran[];
  /** Hanya untuk cara "ditempat". */
  jadwalUkur: JadwalUkur | null;
};

export type MasukanPesanan = DataPesanan & { items: ItemMasukan[] };

export type MasukanDesain = DataPesanan & {
  desain: DesainCustom;
  kelompok: KelompokUkuran;
  jumlah: number;
  /** Jumlah per ukuran S sampai XXL, untuk seragam. Hanya untuk cara "standar". */
  rincian?: RincianUkuran[];
};

const bulat2 = (n: number) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------------------
// Membuat pesanan
// ---------------------------------------------------------------------------

/** Nomor KB-YYMMDD-NNNN menurut tanggal WIB. */
async function buatNomorPesanan(): Promise<string> {
  const tanggal = tanggalWib().slice(2).replaceAll("-", "");
  const id = idPenghitung(tanggal);
  await sanityServerClient.createIfNotExists({
    _id: id,
    _type: "orderCounter",
    tanggal,
    urutan: 0,
  });
  // inc() dievaluasi di server Sanity, jadi dua permintaan bersamaan tidak
  // mungkin mendapat urutan yang sama.
  const hasil = (await sanityServerClient.patch(id).inc({ urutan: 1 }).commit()) as {
    urutan?: number;
  };
  if (!hasil.urutan) throw new Error("Penghitung nomor pesanan tidak terbaca");
  return `KB-${tanggal}-${String(hasil.urutan).padStart(4, "0")}`;
}

const produkDipesanQuery = defineQuery(`
  *[_type == "product" && _id in $ids] {
    _id, name, price, sizes, isAvailable, jenis, kelompokUkuran, tabelUkuran,
    warna, "adaFoto": count(images[defined(asset)]) > 0, "slug": slug.current, "kategori": category->title, "kategoriSlug": category->slug.current
  }
`);

type ProdukDipesan = {
  _id: string;
  name: string;
  price?: number | null;
  sizes?: string[] | null;
  jenis?: string | null;
  kelompokUkuran?: string | null;
  tabelUkuran?: BarisTabelUkuran[] | null;
  kategoriSlug?: string | null;
  isAvailable?: boolean | null;
  slug?: string | null;
  kategori?: string | null;
  warna?: string[] | null;
  adaFoto?: boolean | null;
};

/** Warna yang disimpan ke pesanan. Produk satu warna tidak perlu dipilih lagi. */
function warnaItem(p: ProdukDipesan, diminta?: string | null): string | undefined {
  const pilihan = warnaProduk({ slug: p.slug ?? "", warna: p.warna, adaFoto: Boolean(p.adaFoto) });
  if (diminta ? !pilihan.includes(diminta) : pilihan.length > 1) {
    throw new GalatApi(400, `Pilih warna yang tersedia untuk ${p.name}`);
  }
  return diminta ?? pilihan[0];
}

function ukuranItem(
  p: ProdukDipesan,
  ukuran: string | null,
  masukan: MasukanPesanan,
  angkaDasar: AngkaDasar
): Ukuran[] {
  if (masukan.caraUkur === "badan") return masukan.ukuranBadan;
  if (masukan.caraUkur === "ditempat" || !ukuran) return [];
  const [baris] = tabelUkuranProduk({ ...p, sizes: [ukuran] }, angkaDasar);
  return baris.angka.map((a) => ({ ...a, satuan: "cm" }));
}

export async function buatPesanan(
  userId: string,
  masukan: MasukanPesanan,
  /** Pesanan yang dibuat admin tidak punya batas waktu ditangani. */
  olehAdmin = false
): Promise<{ orderId: string; nomorPesanan: string; siapBayar: boolean }> {
  const ids = [...new Set(masukan.items.map((i) => i.productId))];
  const [daftar, pengaturan] = await Promise.all([
    sanityServerClient.fetch<ProdukDipesan[]>(produkDipesanQuery, { ids }),
    ambilPengaturan(),
  ]);
  const produk = new Map(daftar.map((p) => [p._id, p]));
  if (masukan.caraUkur === "badan") {
    const kurang = titikKurang(daftar.map(kelompokDari), masukan.ukuranBadan);
    if (kurang.length > 0) throw new GalatApi(400, `Lengkapi ukuran badan: ${kurang.join(", ")}`);
  }

  const orderId = idPrivat("order");
  const tx = sanityServerClient.transaction();
  let totalPerkiraan = 0;

  for (const item of masukan.items) {
    // Harga dan ukuran selalu diambil dari katalog, bukan dari klien.
    const p = produk.get(item.productId);
    if (!p) throw new GalatApi(400, "Ada produk yang tidak ditemukan. Muat ulang halaman.");
    if (p.isAvailable === false) throw new GalatApi(409, `${p.name} sedang tidak tersedia`);
    // Label S/M/L hanya berlaku untuk ukuran standar; cara lain mengabaikannya.
    const ukuran = masukan.caraUkur === "standar" ? item.ukuran : null;
    if (masukan.caraUkur === "standar" && p.sizes?.length && !p.sizes.includes(ukuran ?? "")) {
      throw new GalatApi(400, `Pilih ukuran yang tersedia untuk ${p.name}`);
    }
    totalPerkiraan += (p.price ?? 0) * item.jumlah;

    const itemId = idPrivat("orderItem");
    tx.create({
      _id: itemId,
      _type: "orderItem",
      order: rujuk(orderId),
      product: rujuk(p._id),
      namaProdukSnapshot: p.name,
      slugSnapshot: p.slug ?? undefined,
      kategoriSnapshot: p.kategori ?? undefined,
      kelompokUkuranSnapshot: kelompokDari(p),
      ukuran: ukuran ?? undefined,
      warna: warnaItem(p, item.warna),
      jumlah: item.jumlah,
      hargaSatuan: p.price ?? 0,
    });
    // Angka ukuran standar ikut disalin, jadi pesanan lama tidak berubah saat
    // admin memperbarui tabel ukuran produk.
    for (const u of ukuranItem(p, ukuran, masukan, pengaturan.angkaDasar)) {
      tx.create(dokumenUkuran(itemId, u));
    }
  }

  const nomorPesanan = await buatNomorPesanan();
  // Semua produk berharga katalog: tagihan langsung terbit dengan harga yang
  // dilihat pelanggan. Produk konsultasi menunggu harga dari admin.
  const siapBayar = !adaKonsultasi(masukan.items.map((i) => produk.get(i.productId)?.price));
  const sekarang = new Date().toISOString();
  const tagihan = siapBayar ? tagihanBaru(totalPerkiraan, pengaturan.dpPersen, sekarang) : null;
  if (tagihan) tx.create(dokumenInvoice(orderId, nomorPesanan, tagihan));
  tx.create({
    ...dokumenPesanan(masukan, { orderId, nomorPesanan, userId, sekarang }),
    batasTanganiAt: olehAdmin ? undefined : batasTanganiDari(sekarang, pengaturan.batasTanganiJam),
    statusPembayaran: tagihan?.statusBayar ?? "menunggu_harga",
    dpDiminta: tagihan?.jumlahDP,
    hargaDikonfirmasiAt: tagihan ? sekarang : undefined,
    totalHarga: totalPerkiraan,
  });
  tx.create(riwayat(orderId, "baru", userId, "Pesanan dibuat"));

  // Semua dokumen pesanan ditulis sekaligus: tidak ada pesanan tanpa item.
  await tx.commit();
  return { orderId, nomorPesanan, siapBayar };
}

/**
 * Pesanan dari desain pelanggan sendiri. Belum ada harga: admin menetapkannya setelah
 * detailnya disepakati, lalu tagihan terbit seperti pesanan konsultasi lain.
 */
export async function buatPesananDesain(
  userId: string,
  masukan: MasukanDesain,
  referensi: () => Promise<LampiranTersimpan[]>,
  olehAdmin = false
): Promise<{ orderId: string; nomorPesanan: string }> {
  const standar = masukan.caraUkur === "standar";
  if (standar && !masukan.rincian?.length) {
    throw new GalatApi(400, "Desain custom memakai ukuran badan atau diukur di tempat jahit");
  }
  if (masukan.caraUkur === "badan") {
    const kurang = titikKurang([masukan.kelompok], masukan.ukuranBadan);
    if (kurang.length > 0) throw new GalatApi(400, `Lengkapi ukuran badan: ${kurang.join(", ")}`);
  }
  const { batasTanganiJam, angkaDasar } = await ambilPengaturan();
  const { desain } = masukan;
  const orderId = idPrivat("order");
  const sekarang = new Date().toISOString();
  const tx = sanityServerClient.transaction();
  // Seragam dengan beberapa ukuran menjadi satu item per ukuran, seperti pesanan katalog.
  const items: { ukuran?: string; jumlah: number }[] = standar ? masukan.rincian! : [{ jumlah: masukan.jumlah }];
  for (const { ukuran, jumlah } of items) {
    const itemId = idPrivat("orderItem");
    tx.create({
      _id: itemId,
      _type: "orderItem",
      order: rujuk(orderId),
      namaProdukSnapshot: namaDesain(desain),
      kelompokUkuranSnapshot: masukan.kelompok,
      ukuran,
      jumlah,
      hargaSatuan: 0,
    });
    const angka = ukuran
      ? tabelUkuranProduk(
          { sizes: [ukuran], kelompokUkuran: masukan.kelompok, kategoriSlug: desain.untuk },
          angkaDasar
        )[0].angka.map((a) => ({ ...a, satuan: "cm" }))
      : masukan.ukuranBadan;
    for (const u of angka) tx.create(dokumenUkuran(itemId, u));
  }

  const foto = await referensi();
  const nomorPesanan = await buatNomorPesanan();
  tx.create({
    ...dokumenPesanan(masukan, { orderId, nomorPesanan, userId, sekarang }),
    batasTanganiAt: olehAdmin ? undefined : batasTanganiDari(sekarang, batasTanganiJam),
    statusPembayaran: "menunggu_harga",
    totalHarga: 0,
    desain: { ...desain, referensi: foto },
  });
  tx.create(riwayat(orderId, "baru", userId, "Permintaan desain custom dikirim"));
  await tx.commit();
  return { orderId, nomorPesanan };
}

const dokumenUkuran = (itemId: string, u: Ukuran) => ({
  _id: idPrivat("orderMeasurement"),
  _type: "orderMeasurement",
  orderItem: rujuk(itemId),
  namaUkuran: u.namaUkuran,
  nilaiSnapshot: u.nilai,
  satuan: u.satuan,
});

const dokumenPesanan = (
  masukan: DataPesanan,
  x: { orderId: string; nomorPesanan: string; userId: string; sekarang: string }
) => ({
  _id: x.orderId,
  _type: "order",
  user: rujuk(x.userId),
  nomorPesanan: x.nomorPesanan,
  tanggalPesan: x.sekarang,
  status: "baru",
  namaPemesan: masukan.namaPemesan,
  noWhatsapp: masukan.noWhatsapp,
  pengambilan: masukan.pengambilan,
  alamatKirim: masukan.alamatKirim ?? undefined,
  alamatPenagihan: masukan.alamatPenagihan ?? undefined,
  rencanaBayar: masukan.rencanaBayar ?? undefined,
  caraUkur: masukan.caraUkur,
  jadwalUkur: masukan.jadwalUkur ?? undefined,
  // Ongkos kirim diurus di luar tagihan ini.
  ongkir: 0,
  kesepakatanCustom: masukan.catatan ?? undefined,
  stokTerpotong: false,
});

function tagihanBaru(totalTagihan: number, dpPersen: number, sekarang: string) {
  const jumlahDP = jumlahDPDari(totalTagihan, dpPersen);
  return {
    totalTagihan,
    dpPersen,
    jumlahDP,
    jumlahDibayar: 0,
    sisaTagihan: totalTagihan,
    statusBayar: statusBayarDari(totalTagihan, 0, jumlahDP),
    updatedAt: sekarang,
  };
}

const dokumenInvoice = (orderId: string, nomorPesanan: string, tagihan: ReturnType<typeof tagihanBaru>) => ({
  _id: idInvoice(orderId),
  _type: "invoice",
  order: rujuk(orderId),
  nomorInvoice: nomorInvoiceDari(nomorPesanan),
  createdAt: tagihan.updatedAt,
  ...tagihan,
});

function riwayat(orderId: string, status: string, oleh: string, catatan?: string | null) {
  return {
    _id: idPrivat("statusHistory"),
    _type: "statusHistory",
    order: rujuk(orderId),
    status,
    catatan: catatan || undefined,
    changedBy: rujuk(oleh),
    changedAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Harga konsultasi dan target selesai (admin)
// ---------------------------------------------------------------------------

type RingkasPesanan = {
  _id: string;
  _rev: string;
  nomorPesanan: string;
  status: string;
  statusPembayaran: string;
  stokTerpotong?: boolean | null;
  pengambilan: "ambil" | "kirim";
  menungguBayar: number;
  hargaItem: (number | null)[];
  deadline?: string | null;
  caraUkur?: CaraUkur | null;
  jumlahUkuran: number;
};

const ringkasPesananQuery = defineQuery(`
  *[_type == "order" && _id == $id][0] {
    _id, _rev, nomorPesanan, status, statusPembayaran, stokTerpotong, pengambilan, caraUkur, deadline,
    "hargaItem": *[_type == "orderItem" && order._ref == ^._id].hargaSatuan,
    "jumlahUkuran": count(*[_type == "orderMeasurement" && orderItem->order._ref == ^._id]),
    "menungguBayar": count(*[_type == "payment" && order._ref == ^._id
      && statusVerifikasi == "pending"])
  }
`);

async function ambilRingkas(orderId: string): Promise<RingkasPesanan> {
  const order = await sanityServerClient.fetch<RingkasPesanan | null>(ringkasPesananQuery, {
    id: orderId,
  });
  if (!order) throw new GalatApi(404, "Pesanan tidak ditemukan");
  return order;
}

const KONFLIK = "Data baru saja diubah orang lain. Muat ulang lalu coba lagi.";

export async function tetapkanHarga(
  orderId: string,
  input: { totalHarga: number; deadline: string; kesepakatan: string | null }
) {
  const order = await ambilRingkas(orderId);
  if (statusTerminal(order.status)) {
    throw new GalatApi(409, "Pesanan sudah final, harga tidak bisa diubah");
  }
  // Nominal yang sedang dibayar pelanggan tidak boleh berubah di tengah jalan.
  if (order.menungguBayar > 0) {
    throw new GalatApi(409, "Ada pembayaran yang menunggu. Selesaikan dulu sebelum mengubah harga.");
  }

  const lama = await ambilInvoice(orderId);
  // Pelanggan sudah melihat atau membayar harga ini, jadi tidak boleh berubah sepihak.
  if (lama && !adaKonsultasi(order.hargaItem)) {
    throw new GalatApi(409, "Pesanan ini memakai harga katalog, jadi harganya tidak bisa diubah");
  }
  if (lama && lama.jumlahDibayar > 0) {
    throw new GalatApi(409, "Pelanggan sudah membayar, jadi harga tidak bisa diubah lagi");
  }

  const totalTagihan = input.totalHarga;
  const sekarang = new Date().toISOString();
  const tagihan = tagihanBaru(totalTagihan, (await ambilPengaturan()).dpPersen, sekarang);
  const { jumlahDP } = tagihan;

  const tx = sanityServerClient.transaction();
  tx.patch(orderId, (p) =>
    p.ifRevisionId(order._rev).setIfMissing({ ditanganiAt: sekarang }).set({
      totalHarga: input.totalHarga,
      ongkir: 0,
      dpDiminta: jumlahDP,
      deadline: input.deadline,
      statusPembayaran: tagihan.statusBayar,
      hargaDikonfirmasiAt: sekarang,
      ...(input.kesepakatan === null ? {} : { kesepakatanCustom: input.kesepakatan }),
    })
  );
  if (lama) {
    tx.patch(lama._id, (p) => p.ifRevisionId(lama._rev).set(tagihan));
  } else {
    tx.create(dokumenInvoice(orderId, order.nomorPesanan, tagihan));
  }
  try {
    await tx.commit();
  } catch {
    throw new GalatApi(409, KONFLIK);
  }
  return { nomorPesanan: order.nomorPesanan, totalTagihan, jumlahDP };
}

/** Atur target selesai dan catatan tanpa menyentuh harga. */
export async function aturTarget(orderId: string, input: { deadline: string; kesepakatan: string }) {
  const order = await ambilRingkas(orderId);
  if (statusTerminal(order.status)) {
    throw new GalatApi(409, "Pesanan sudah ditutup, target tidak bisa diubah");
  }
  try {
    // Revisi diperiksa supaya tidak menimpa pembatalan otomatis yang baru terjadi.
    await sanityServerClient
      .patch(orderId)
      .ifRevisionId(order._rev)
      .setIfMissing({ ditanganiAt: new Date().toISOString() })
      .set({ deadline: input.deadline, kesepakatanCustom: input.kesepakatan })
      .commit();
  } catch {
    throw new GalatApi(409, KONFLIK);
  }
  return { nomorPesanan: order.nomorPesanan, berubah: order.deadline !== input.deadline };
}

// ---------------------------------------------------------------------------
// Mengubah status produksi (admin)
// ---------------------------------------------------------------------------

const kebutuhanQuery = defineQuery(`
  *[_type == "orderItem" && order._ref == $orderId] {
    jumlah,
    "bahan": *[_type == "materialRequirement" && product._ref == ^.product._ref] {
      kebutuhanPerUnit,
      "material": material->{_id, _rev, nama, satuan, stokSaatIni}
    }
  }
`);

type BahanDb = {
  _id: string;
  _rev: string;
  nama: string;
  satuan: string;
  stokSaatIni?: number | null;
};
type KebutuhanDb = {
  jumlah: number;
  bahan: { kebutuhanPerUnit: number; material: BahanDb | null }[];
};

async function hitungKebutuhan(orderId: string) {
  const items = await sanityServerClient.fetch<KebutuhanDb[]>(kebutuhanQuery, { orderId });
  const total = new Map<string, { bahan: BahanDb; pakai: number }>();
  for (const item of items) {
    for (const b of item.bahan) {
      if (!b.material) continue;
      const sebelumnya = total.get(b.material._id)?.pakai ?? 0;
      total.set(b.material._id, {
        bahan: b.material,
        pakai: bulat2(sebelumnya + b.kebutuhanPerUnit * item.jumlah),
      });
    }
  }
  return [...total.values()];
}

export type SerahTerima = {
  metode: "ambil" | "kirim";
  kurir: string | null;
  nomorResi: string | null;
};

export async function ubahStatus(
  orderId: string,
  input: {
    status: StatusPesanan;
    catatan: string | null;
    adminId: string;
    /** Lanjut walau catatan stok kurang, misalnya bahan belum dicatat masuk. */
    paksaStok?: boolean;
    serahTerima?: SerahTerima;
  }
) {
  const order = await ambilRingkas(orderId);
  const { status, serahTerima } = input;
  if (!bolehTransisi(order.status, status)) {
    throw new GalatApi(409, pesanTransisiTidakSah(order.status, status));
  }
  if (butuhStok(status) && !dpTerpenuhi(order.statusPembayaran)) {
    throw new GalatApi(409, "Produksi belum bisa dimulai: DP belum terverifikasi");
  }
  if (status === "selesai" && !sudahLunas(order.statusPembayaran)) {
    throw new GalatApi(409, "Pesanan belum lunas. Catat pelunasan sebelum serah terima.");
  }
  if (status === "selesai" && !serahTerima) {
    throw new GalatApi(409, "Selesaikan pesanan lewat formulir serah terima");
  }

  if (butuhStok(status) && order.caraUkur === "ditempat" && order.jumlahUkuran === 0) {
    throw new GalatApi(409, "Catat hasil ukur badan pelanggan dulu sebelum kain dipotong.");
  }

  const sekarang = new Date().toISOString();
  const potongStok = butuhStok(status) && !order.stokTerpotong;
  const tx = sanityServerClient.transaction();

  if (potongStok) {
    const kebutuhan = await hitungKebutuhan(orderId);
    const kurang = kebutuhan.filter((k) => k.pakai > (k.bahan.stokSaatIni ?? 0));
    if (kurang.length > 0 && !input.paksaStok) {
      const rincian = kurang.map(
        ({ bahan, pakai }) =>
          `${bahan.nama} butuh ${pakai} ${bahan.satuan}, tercatat ${bahan.stokSaatIni ?? 0}`
      );
      throw new GalatApi(409, `Stok kurang: ${rincian.join("; ")}`, { stokKurang: true });
    }
    for (const { bahan, pakai } of kebutuhan) {
      const stok = bahan.stokSaatIni ?? 0;
      const selisih = bulat2(pakai - stok);
      tx.create({
        _id: idMutasiPesanan(orderId, bahan._id),
        _type: "stockMutation",
        material: rujuk(bahan._id),
        order: rujuk(orderId),
        jenis: "pemakaian",
        jumlah: pakai,
        catatan:
          selisih > 0
            ? `Pesanan ${order.nomorPesanan} (stok tercatat kurang ${selisih} ${bahan.satuan})`
            : `Pesanan ${order.nomorPesanan}`,
        createdAt: sekarang,
      });
      tx.patch(bahan._id, (p) =>
        p.ifRevisionId(bahan._rev).set({ stokSaatIni: Math.max(0, bulat2(stok - pakai)) })
      );
    }
  }

  tx.patch(orderId, (p) =>
    p.ifRevisionId(order._rev).setIfMissing({ ditanganiAt: sekarang }).set({
      status,
      ...(potongStok ? { stokTerpotong: true } : {}),
    })
  );
  tx.create(riwayat(orderId, status, input.adminId, input.catatan));
  if (serahTerima) {
    tx.create({
      _id: idPrivat("handover"),
      _type: "handover",
      order: rujuk(orderId),
      metode: serahTerima.metode,
      kurir: serahTerima.kurir ?? undefined,
      nomorResi: serahTerima.nomorResi ?? undefined,
      tanggalSerah: sekarang,
    });
  }

  try {
    await tx.commit();
  } catch {
    throw new GalatApi(409, KONFLIK);
  }
  return { nomorPesanan: order.nomorPesanan };
}

// ---------------------------------------------------------------------------
// Mencatat ukuran badan (admin)
// ---------------------------------------------------------------------------

/** Ganti ukuran badan sebuah pesanan, misalnya setelah diukur di tempat jahit. */
export async function catatUkuran(orderId: string, ukuran: Ukuran[]) {
  const order = await ambilRingkas(orderId);
  if (statusTerminal(order.status)) {
    throw new GalatApi(409, "Pesanan sudah ditutup, ukuran tidak bisa diubah");
  }
  if (order.caraUkur === "standar") {
    throw new GalatApi(409, "Pesanan ini memakai ukuran standar");
  }
  const lama = await sanityServerClient.fetch<{ item: string; ukuran: string[] }[]>(
    `*[_type == "orderItem" && order._ref == $orderId]{
      "item": _id, "ukuran": *[_type == "orderMeasurement" && orderItem._ref == ^._id]._id
    }`,
    { orderId }
  );
  const tx = sanityServerClient.transaction();
  for (const { item, ukuran: idLama } of lama) {
    for (const id of idLama) tx.delete(id);
    for (const u of ukuran) {
      tx.create({
        _id: idPrivat("orderMeasurement"),
        _type: "orderMeasurement",
        orderItem: rujuk(item),
        namaUkuran: u.namaUkuran,
        nilaiSnapshot: u.nilai,
        satuan: u.satuan,
      });
    }
  }
  // Menyentuh pesanan agar dua penyimpanan bersamaan bentrok, bukan tercampur.
  tx.patch(orderId, (p) =>
    p
      .ifRevisionId(order._rev)
      .setIfMissing({ ditanganiAt: new Date().toISOString() })
      .set({ caraUkur: order.caraUkur ?? "badan" })
  );
  try {
    await tx.commit();
  } catch {
    throw new GalatApi(409, KONFLIK);
  }
}
