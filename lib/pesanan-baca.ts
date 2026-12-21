import "server-only";
import { sanityServerClient } from "@/sanity/lib/server";
import { lewatTenggat } from "@/lib/batas-bayar";
import { sapuPembayaranKedaluwarsa } from "@/lib/payments";
import type { DetailPesanan } from "@/lib/tipe";

const kolomDetail = `
  _id, nomorPesanan, tanggalPesan, deadline, status, statusPembayaran,
  namaPemesan, noWhatsapp, pengambilan, alamatKirim, alamatPenagihan, rencanaBayar{metode, skema}, totalHarga, kesepakatanCustom,
  hargaDikonfirmasiAt, stokTerpotong, caraUkur, jadwalUkur{tanggal, jam},
  "ongkir": coalesce(ongkir, 0),
  "userId": user._ref,
  "email": user->email,
  "items": *[_type == "orderItem" && order._ref == ^._id] | order(namaProdukSnapshot asc) {
    _id, namaProdukSnapshot, slugSnapshot, kategoriSnapshot, ukuran, jumlah, hargaSatuan,
    "measurements": *[_type == "orderMeasurement" && orderItem._ref == ^._id] {
      _id, namaUkuran, "nilai": nilaiSnapshot, satuan
    }
  },
  "statusHistory": *[_type == "statusHistory" && order._ref == ^._id] | order(changedAt asc) {
    _id, status, catatan, changedAt
  },
  "payments": *[_type == "payment" && order._ref == ^._id] | order(dibayarAt asc) {
    _id, jenis, metode, jumlah, statusVerifikasi, midtransUrl, alasanTolak,
    catatanPelanggan, dibayarAt, diverifikasiAt, "adaBukti": defined(buktiKunci)
  },
  "revisions": *[_type == "revision" && order._ref == ^._id] | order(createdAt asc) {
    _id, deskripsi, status, diajukanOleh, createdAt,
    "lampiran": coalesce(lampiran[]{ _key, catatan }, [])
  },
  "handover": *[_type == "handover" && order._ref == ^._id][0]{
    metode, kurir, nomorResi, tanggalSerah
  },
  "invoice": *[_type == "invoice" && order._ref == ^._id][0]{
    nomorInvoice, totalTagihan, jumlahDP, jumlahDibayar, sisaTagihan, statusBayar, createdAt, updatedAt
  }
`;

export async function ambilPesananPelanggan(userId: string): Promise<DetailPesanan[]> {
  return sanityServerClient.fetch<DetailPesanan[]>(
    `*[_type == "order" && user._ref == $userId] | order(tanggalPesan desc) [0...100] {${kolomDetail}}`,
    { userId }
  );
}

/** Cari pesanan lewat nomor, misalnya KB-261214-0001. */
export async function ambilPesananByNomor(nomor: string): Promise<DetailPesanan | null> {
  return sanityServerClient.fetch<DetailPesanan | null>(
    `*[_type == "order" && nomorPesanan == $nomor][0] {${kolomDetail}}`,
    { nomor }
  );
}

/**
 * Seperti `ambilPesananByNomor`, tetapi pembayaran online yang sudah lewat batas
 * waktu ditutup lebih dulu, jadi halaman tidak menampilkan tagihan yang mati.
 */
export async function ambilPesananSegar(nomor: string): Promise<DetailPesanan | null> {
  const p = await ambilPesananByNomor(nomor);
  const adaYangLewat = p?.payments.some(
    (b) => b.statusVerifikasi === "pending" && b.metode !== "transfer" && b.metode !== "tunai" && lewatTenggat(b.dibayarAt)
  );
  if (!p || !adaYangLewat) return p;
  await sapuPembayaranKedaluwarsa(p._id);
  return ambilPesananByNomor(nomor);
}
