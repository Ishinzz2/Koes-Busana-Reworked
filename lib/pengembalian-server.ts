import "server-only";
import { idPrivat } from "@/sanity/lib/privat";
import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi } from "@/lib/api";
import { formatRupiah, tanggalWib } from "@/lib/format";
import { ambilInvoice } from "@/lib/invoice";
import { rujuk } from "@/lib/kunci";
import { harusDikembalikan, type MetodeKembali } from "@/lib/pengembalian";
import { statusBayarDari } from "@/lib/tagihan";

export type MasukanPengembalian = {
  jumlah: number;
  tanggal: string;
  metode: MetodeKembali;
  referensi: string | null;
  buktiKunci: string | null;
  /** Sisa yang dilihat admin di layar. Bila sudah berubah, permintaan ini basi. */
  sisaDilihat: number;
};

const BASI = "Catatan pengembalian baru saja berubah. Muat ulang halaman.";

/**
 * Catat uang yang sudah dikembalikan. Dokumennya dibuat bersama patch invoice
 * ber-`ifRevisionId`, dan sisa yang dilihat admin harus masih sama. Klik ganda
 * atau pengiriman ulang tidak bisa mencatat uang yang sama dua kali.
 */
export async function catatPengembalian(orderId: string, isi: MasukanPengembalian, adminId: string) {
  const [order, invoice] = await Promise.all([
    sanityServerClient.fetch<{ _rev: string; status: string; nomorPesanan: string; tanggalPesan: string } | null>(
      `*[_type == "order" && _id == $id][0]{ _rev, status, nomorPesanan, tanggalPesan }`,
      { id: orderId }
    ),
    ambilInvoice(orderId),
  ]);
  if (!order) throw new GalatApi(404, "Pesanan tidak ditemukan");
  const sisa = harusDikembalikan(order.status, invoice);
  if (!invoice || sisa <= 0) throw new GalatApi(409, "Tidak ada uang yang perlu dikembalikan");
  if (isi.sisaDilihat !== sisa) throw new GalatApi(409, BASI);
  if (isi.jumlah > sisa) throw new GalatApi(400, `Jumlah melebihi yang harus dikembalikan (${formatRupiah(sisa)})`);
  if (isi.tanggal > tanggalWib()) throw new GalatApi(400, "Tanggal pengembalian masih di masa depan");
  if (isi.tanggal < tanggalWib(new Date(order.tanggalPesan))) {
    throw new GalatApi(400, "Tanggal pengembalian lebih awal dari tanggal pesanan");
  }

  const sekarang = new Date().toISOString();
  const jumlahDikembalikan = invoice.jumlahDikembalikan + isi.jumlah;
  // Kelebihan bayar yang sudah dikembalikan membuat tagihan kembali lunas.
  // Pada pesanan batal, status bayar dibiarkan sebagai catatan.
  const statusBayar =
    order.status === "dibatalkan"
      ? invoice.statusBayar
      : statusBayarDari(invoice.totalTagihan, invoice.jumlahDibayar - jumlahDikembalikan, invoice.jumlahDP);

  const id = idPrivat("pengembalian");
  const tx = sanityServerClient.transaction();
  tx.create({
    _id: id,
    _type: "pengembalian",
    order: rujuk(orderId),
    jumlah: isi.jumlah,
    tanggal: isi.tanggal,
    metode: isi.metode,
    referensi: isi.referensi ?? undefined,
    buktiKunci: isi.buktiKunci ?? undefined,
    dicatatOleh: rujuk(adminId),
    createdAt: sekarang,
  });
  tx.patch(invoice._id, (p) =>
    p.ifRevisionId(invoice._rev).set({ jumlahDikembalikan, statusBayar, updatedAt: sekarang })
  );
  tx.patch(orderId, (p) => p.ifRevisionId(order._rev).set({ statusPembayaran: statusBayar }));
  try {
    await tx.commit();
  } catch {
    throw new GalatApi(409, BASI);
  }
  return { _id: id, nomorPesanan: order.nomorPesanan, sisa: sisa - isi.jumlah };
}

export type PerluDikembalikan = {
  orderId: string;
  nomorPesanan: string;
  namaPemesan: string;
  status: string;
  totalTagihan: number;
  jumlahDibayar: number;
  jumlahDikembalikan: number;
  sejak: string;
};

/** Semua pesanan yang uangnya masih harus dikembalikan, yang terlama lebih dulu. */
export async function ambilPerluDikembalikan() {
  const daftar = await sanityServerClient.fetch<PerluDikembalikan[]>(
    `*[_type == "invoice" && jumlahDibayar > coalesce(jumlahDikembalikan, 0)
      && (order->status == "dibatalkan" || jumlahDibayar - coalesce(jumlahDikembalikan, 0) > totalTagihan)]
      | order(updatedAt asc) [0...100] {
        "orderId": order._ref, "nomorPesanan": order->nomorPesanan, "namaPemesan": order->namaPemesan,
        "status": order->status, totalTagihan, jumlahDibayar,
        "jumlahDikembalikan": coalesce(jumlahDikembalikan, 0),
        "sejak": coalesce(
          *[_type == "statusHistory" && order._ref == ^.order._ref && status == "dibatalkan"][0].changedAt,
          updatedAt
        )
      }`
  );
  return daftar.map((p) => ({ ...p, sisa: harusDikembalikan(p.status, p) }));
}
