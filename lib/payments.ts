import "server-only";
import { randomUUID } from "node:crypto";
import { defineQuery } from "next-sanity";
import { sanityServerClient } from "@/sanity/lib/server";
import { idPrivat } from "@/sanity/lib/privat";
import { GalatApi, pesanGalat } from "@/lib/api";
import type { UserSesi } from "@/lib/auth";
import { formatRupiah } from "@/lib/format";
import { ambilInvoice, terapkanVerifikasi } from "@/lib/invoice";
import { rujuk } from "@/lib/kunci";
import { logger } from "@/lib/logger";
import {
  ambilStatusMidtrans,
  buatTransaksiSnap,
  keputusanDari,
  simulasiBayar,
  type KeputusanBayar,
} from "@/lib/midtrans";
import { lewatTenggat } from "@/lib/batas-bayar";
import { lewatBatasTangani } from "@/lib/batas-tangani";
import { notifikasiPesanan } from "@/lib/notify";
import { RENTANG } from "@/lib/pengaturan";
import { ambilPengaturan } from "@/lib/pengaturan-server";
import { statusTerminal } from "@/lib/order-status";
import { nominalUntuk } from "@/lib/tagihan";
import type { JenisBayar, MetodeBayar, StatusVerifikasi } from "@/lib/tipe";

const pesananBayarQuery = defineQuery(`
  *[_type == "order" && _id == $id][0] {
    _id, _rev, nomorPesanan, status, batasTanganiAt, ditanganiAt, namaPemesan, noWhatsapp,
    "userId": user._ref, "email": user->email,
    "menunggu": count(*[_type == "payment" && order._ref == ^._id
      && statusVerifikasi == "pending"])
  }
`);

type PesananBayar = {
  _id: string;
  _rev: string;
  nomorPesanan: string;
  status: string;
  batasTanganiAt?: string | null;
  ditanganiAt?: string | null;
  namaPemesan: string;
  noWhatsapp: string;
  userId: string;
  email?: string | null;
  menunggu: number;
};

/**
 * Catat satu pembayaran berstatus menunggu.
 *
 * Nominal dihitung dari invoice. Dokumen dibuat bersama patch pesanan
 * ber-`ifRevisionId`, jadi klik ganda membuat salah satu permintaan gagal dan
 * paling banyak ada satu pembayaran menunggu per pesanan.
 */
async function catatMenunggu(
  user: UserSesi,
  orderId: string,
  jenis: JenisBayar,
  metode: MetodeBayar,
  tambahan: Record<string, unknown>
) {
  const order = await sanityServerClient.fetch<PesananBayar | null>(pesananBayarQuery, {
    id: orderId,
  });
  if (!order || (user.role !== "admin" && order.userId !== user._id)) {
    throw new GalatApi(404, "Pesanan tidak ditemukan");
  }
  if (statusTerminal(order.status)) {
    throw new GalatApi(409, "Pesanan sudah selesai atau dibatalkan");
  }
  // Jangan terima uang untuk pesanan yang sebentar lagi dibatalkan otomatis.
  if (user.role !== "admin" && lewatBatasTangani(order)) {
    throw new GalatApi(409, "Pesanan ini melewati batas waktu penanganan dan akan dibatalkan. Muat ulang halaman.");
  }
  if (order.menunggu > 0) {
    throw new GalatApi(409, "Masih ada pembayaran yang menunggu. Selesaikan atau batalkan dulu.");
  }
  const invoice = await ambilInvoice(orderId);
  if (!invoice) throw new GalatApi(409, "Harga belum ditetapkan, jadi belum bisa dibayar");
  const jumlah = nominalUntuk(jenis, invoice);
  if (jumlah === null) throw new GalatApi(409, "Jenis pembayaran ini tidak sesuai dengan tagihan");

  const paymentId = idPrivat("payment");
  const tx = sanityServerClient.transaction();
  tx.create({
    _id: paymentId,
    _type: "payment",
    order: rujuk(orderId),
    jenis,
    metode,
    jumlah,
    statusVerifikasi: "pending",
    dibayarAt: new Date().toISOString(),
    ...tambahan,
  });
  tx.patch(orderId, (p) => p.ifRevisionId(order._rev).set({ pembayaranTerakhir: paymentId }));
  try {
    await tx.commit();
  } catch {
    throw new GalatApi(409, "Pembayaran lain baru saja dibuat. Muat ulang halaman.");
  }
  return { paymentId, jumlah, order };
}

export async function kirimBuktiTransfer(
  user: UserSesi,
  input: { orderId: string; jenis: JenisBayar; buktiKunci: string; catatan: string | null }
) {
  const { paymentId } = await catatMenunggu(user, input.orderId, input.jenis, "transfer", {
    buktiKunci: input.buktiKunci,
    catatanPelanggan: input.catatan ?? undefined,
  });
  return { paymentId };
}

/** Uang tunai yang diterima langsung di toko; hanya dicatat oleh admin. */
export async function catatTunai(admin: UserSesi, orderId: string, jenis: JenisBayar) {
  const { paymentId, jumlah } = await catatMenunggu(admin, orderId, jenis, "tunai", {});
  await putuskanPembayaran(
    { _id: paymentId, jenis, metode: "tunai", jumlah, statusVerifikasi: "pending", orderId },
    { status: "valid", adminId: admin._id, catatan: "Tunai diterima di toko" }
  );
  return { paymentId };
}

export async function mulaiBayarOnline(
  user: UserSesi,
  input: { orderId: string; jenis: JenisBayar; metode: "qris" | "gopay" }
): Promise<{ url: string }> {
  const midtransOrderId = `KB-${randomUUID()}`;
  const batasMenit = (await ambilPengaturan()).batasBayarMenit;
  const { paymentId, jumlah, order } = await catatMenunggu(
    user,
    input.orderId,
    input.jenis,
    input.metode,
    { midtransOrderId, batasMenit }
  );

  let url = `/simulasi-bayar/${paymentId}`;
  if (!simulasiBayar) {
    try {
      url = await buatTransaksiSnap({
        midtransOrderId,
        jumlah,
        metode: input.metode,
        nama: order.namaPemesan,
        email: order.email,
        telepon: order.noWhatsapp,
        nomorPesanan: order.nomorPesanan,
        batasMenit,
      });
    } catch (galat) {
      logger.error("Midtrans gagal membuat transaksi", { paymentId, pesan: pesanGalat(galat) });
      await sanityServerClient
        .patch(paymentId)
        .set({ statusVerifikasi: "kedaluwarsa", catatanVerifikasi: "Transaksi gagal dibuat" })
        .commit();
      throw new GalatApi(
        502,
        "Layanan pembayaran sedang bermasalah. Coba lagi atau pilih transfer bank."
      );
    }
  }
  await sanityServerClient.patch(paymentId).set({ midtransUrl: url }).commit();
  return { url };
}

// ---------------------------------------------------------------------------
// Keputusan atas sebuah pembayaran
// ---------------------------------------------------------------------------

export type PembayaranDb = {
  _id: string;
  jenis: JenisBayar;
  metode: MetodeBayar;
  jumlah: number;
  statusVerifikasi: StatusVerifikasi;
  orderId: string;
  nomorPesanan?: string;
  userId?: string;
  orderStatus?: string;
  buktiKunci?: string | null;
  midtransOrderId?: string | null;
  dibayarAt?: string;
  batasMenit?: number | null;
};

const kolomPembayaran = `
  _id, jenis, metode, jumlah, statusVerifikasi, buktiKunci, midtransOrderId, dibayarAt, batasMenit,
  "orderId": order._ref, "nomorPesanan": order->nomorPesanan,
  "userId": order->user._ref, "orderStatus": order->status
`;

export async function ambilPembayaran(id: string): Promise<PembayaranDb | null> {
  return sanityServerClient.fetch<PembayaranDb | null>(
    `*[_type == "payment" && _id == $id][0]{${kolomPembayaran}}`,
    { id }
  );
}

export async function ambilPembayaranMidtrans(id: string): Promise<PembayaranDb | null> {
  return sanityServerClient.fetch<PembayaranDb | null>(
    `*[_type == "payment" && midtransOrderId == $id][0]{${kolomPembayaran}}`,
    { id }
  );
}

export async function putuskanPembayaran(
  p: PembayaranDb,
  keputusan: {
    status: Exclude<KeputusanBayar, "pending">;
    alasan?: string | null;
    catatan?: string | null;
    adminId?: string | null;
  }
) {
  // Midtrans bisa mengirim notifikasi yang sama berkali-kali.
  if (p.statusVerifikasi === keputusan.status) return;

  const hasil = await terapkanVerifikasi({
    paymentId: p._id,
    orderId: p.orderId,
    jenis: p.jenis,
    jumlah: p.jumlah,
    ...keputusan,
  });
  if (!hasil.ok) throw new Error(hasil.error);

  logger.info("Status pembayaran berubah", {
    paymentId: p._id,
    metode: p.metode,
    status: keputusan.status,
    statusBayar: hasil.invoice.statusBayar,
  });

  if (keputusan.status === "kedaluwarsa") return;
  const valid = keputusan.status === "valid";
  const baruDp = hasil.invoice.statusBayar === "dp_terbayar";
  await notifikasiPesanan({
    orderId: p.orderId,
    peristiwa: valid ? "pembayaran_diverifikasi" : "pembayaran_ditolak",
    subjek: !valid
      ? "Pembayaran belum bisa diterima"
      : baruDp
        ? "DP diterima, pesanan belum lunas"
        : "Pembayaran diterima",
    isi: valid
      ? baruDp
        ? `Pembayaran ${formatRupiah(p.jumlah)} sudah kami terima. Ini baru uang muka (DP), pesanan belum lunas. Sisa tagihan ${formatRupiah(hasil.invoice.sisaTagihan)} dilunasi sebelum pesanan diambil atau dikirim.`
        : `Pembayaran ${formatRupiah(p.jumlah)} sudah kami terima. Sisa tagihan ${formatRupiah(hasil.invoice.sisaTagihan)}.`
      : `Pembayaran ${formatRupiah(p.jumlah)} belum bisa diterima. ${keputusan.alasan ?? ""} Buka halaman pesanan untuk membayar ulang.`,
  });
}

const sudahLewat = (p: PembayaranDb) =>
  p.dibayarAt != null && lewatTenggat({ dibayarAt: p.dibayarAt, batasMenit: p.batasMenit });

/**
 * Samakan pembayaran online dengan data Midtrans. Dipanggil webhook, tombol
 * "Periksa status", dan saat halaman pesanan dibuka. Status selalu dibaca
 * langsung dari Midtrans, jadi isi webhook tidak pernah dipercaya begitu saja.
 */
export async function selaraskanMidtrans(p: PembayaranDb): Promise<KeputusanBayar> {
  if (p.metode === "transfer" || p.metode === "tunai") return p.statusVerifikasi;
  const lewat = p.statusVerifikasi === "pending" && sudahLewat(p);
  const kedaluwarsakan = async () => {
    await putuskanPembayaran(p, { status: "kedaluwarsa", catatan: "Melewati batas waktu pembayaran" });
    return "kedaluwarsa" as const;
  };

  if (simulasiBayar) return lewat ? kedaluwarsakan() : p.statusVerifikasi;
  if (!p.midtransOrderId) return p.statusVerifikasi;
  const status = await ambilStatusMidtrans(p.midtransOrderId);
  // Tanpa transaksi di Midtrans (cara bayar tidak pernah dipilih), batas waktu
  // dihitung di sini. Bila ada, Midtrans sendiri mengirim status "expire".
  if (!status) return lewat ? kedaluwarsakan() : p.statusVerifikasi;

  // Dana yang dikembalikan lewat Midtrans tetap pernah diterima. Pengembaliannya
  // dicatat admin tersendiri, jadi pembayaran ini tidak diubah menjadi ditolak.
  if (p.statusVerifikasi === "valid" && status.transaction_status.endsWith("refund")) return "valid";

  const keputusan = keputusanDari(status);
  if (keputusan === "pending") return keputusan;
  if (keputusan === "valid" && Number(status.gross_amount) !== p.jumlah) {
    throw new Error(`Nominal Midtrans berbeda dari tagihan (${p._id})`);
  }
  await putuskanPembayaran(p, {
    status: keputusan,
    alasan: keputusan === "ditolak" ? "Pembayaran dibatalkan atau ditolak penyedia." : null,
    catatan: `Midtrans: ${status.transaction_status}`,
  });
  return keputusan;
}

/**
 * Tandai kedaluwarsa semua pembayaran online yang sudah lewat batas waktu.
 * Dipanggil saat halaman pesanan dan panel admin dibuka, serta oleh cron,
 * supaya statusnya tidak menggantung walau tidak ada yang menekan "Periksa".
 * `orderId` membatasi sapuan ke satu pesanan.
 */
export async function sapuPembayaranKedaluwarsa(orderId?: string): Promise<number> {
  // Tiap pembayaran punya batasnya sendiri. Kueri memakai batas terpendek yang
  // mungkin, lalu yang belum lewat disaring di bawah.
  const batas = new Date(Date.now() - RENTANG.batasBayarMenit.min * 60_000).toISOString();
  const calon = await sanityServerClient.fetch<PembayaranDb[]>(
    `*[_type == "payment" && statusVerifikasi == "pending" && metode in ["qris", "gopay"]
      && dibayarAt < $batas && (!defined($orderId) || order._ref == $orderId)] | order(dibayarAt asc) [0...100]{${kolomPembayaran}}`,
    { batas, orderId: orderId ?? null }
  );
  const daftar = calon.filter(sudahLewat);
  let jumlah = 0;
  for (const p of daftar) {
    try {
      if ((await selaraskanMidtrans(p)) === "kedaluwarsa") jumlah += 1;
    } catch (galat) {
      // Satu pembayaran bermasalah tidak boleh menghalangi halaman terbuka.
      logger.error("Gagal menyapu pembayaran kedaluwarsa", {
        paymentId: p._id,
        pesan: galat instanceof Error ? galat.message : String(galat),
      });
    }
  }
  return jumlah;
}
