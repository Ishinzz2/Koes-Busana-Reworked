import "server-only";
import { sanityServerClient } from "@/sanity/lib/server";
import { lewatTenggat } from "@/lib/batas-bayar";
import { sapuBatasWaktu } from "@/lib/batal-otomatis";
import { lewatBatasTangani } from "@/lib/batas-tangani";
import { DP_PERSEN } from "@/lib/tagihan";
import type { DetailPesanan } from "@/lib/tipe";

const kolomDetail = `
  _id, nomorPesanan, tanggalPesan, batasTanganiAt, ditanganiAt, dibatalkanOtomatisAt, deadline, status, statusPembayaran,
  namaPemesan, noWhatsapp, pengambilan, alamatKirim, alamatPenagihan, rencanaBayar{metode, skema}, totalHarga, kesepakatanCustom,
  hargaDikonfirmasiAt, stokTerpotong, caraUkur, jadwalUkur{tanggal, jam},
  "desain": select(defined(desain) => desain{
    jenis, untuk, deskripsi, bahan, anggaran, dibutuhkan,
    "referensi": coalesce(referensi[]{ _key, catatan }, [])
  }),
  "ongkir": coalesce(ongkir, 0),
  "userId": user._ref,
  "email": user->email,
  "items": *[_type == "orderItem" && order._ref == ^._id] | order(namaProdukSnapshot asc, ukuran asc) {
    _id, namaProdukSnapshot, slugSnapshot, kategoriSnapshot, kelompokUkuranSnapshot, ukuran, warna, jumlah, hargaSatuan,
    "measurements": *[_type == "orderMeasurement" && orderItem._ref == ^._id] {
      _id, namaUkuran, "nilai": nilaiSnapshot, satuan
    }
  },
  "statusHistory": *[_type == "statusHistory" && order._ref == ^._id] | order(changedAt asc) {
    _id, status, catatan, changedAt, otomatis
  },
  "payments": *[_type == "payment" && order._ref == ^._id] | order(dibayarAt asc) {
    _id, jenis, metode, jumlah, statusVerifikasi, midtransUrl, alasanTolak,
    catatanPelanggan, dibayarAt, batasMenit, diverifikasiAt, "adaBukti": defined(buktiKunci)
  },
  "pengembalian": *[_type == "pengembalian" && order._ref == ^._id] | order(createdAt asc) {
    _id, jumlah, tanggal, metode, referensi, "adaBukti": defined(buktiKunci)
  },
  "revisions": *[_type == "revision" && order._ref == ^._id] | order(createdAt asc) {
    _id, deskripsi, status, diajukanOleh, createdAt,
    "lampiran": coalesce(lampiran[]{ _key, catatan }, [])
  },
  "handover": *[_type == "handover" && order._ref == ^._id][0]{
    metode, kurir, nomorResi, tanggalSerah
  },
  "invoice": *[_type == "invoice" && order._ref == ^._id][0]{
    nomorInvoice, totalTagihan, "dpPersen": coalesce(dpPersen, ${DP_PERSEN}), jumlahDP, jumlahDibayar,
    "jumlahDikembalikan": coalesce(jumlahDikembalikan, 0), sisaTagihan, statusBayar, createdAt, updatedAt
  }
`;

export async function ambilPesananPelanggan(userId: string): Promise<DetailPesanan[]> {
  const ambil = () =>
    sanityServerClient.fetch<DetailPesanan[]>(
      `*[_type == "order" && user._ref == $userId] | order(tanggalPesan desc) [0...100] {${kolomDetail}}`,
      { userId }
    );
  const pesanan = await ambil();
  const lewat = pesanan.filter((p) => lewatBatasTangani(p));
  if (lewat.length === 0) return pesanan;
  for (const p of lewat) await sapuBatasWaktu(p._id);
  return ambil();
}

/** Cari pesanan lewat nomor, misalnya KB-261214-0001. */
export async function ambilPesananByNomor(nomor: string): Promise<DetailPesanan | null> {
  return sanityServerClient.fetch<DetailPesanan | null>(
    `*[_type == "order" && nomorPesanan == $nomor][0] {${kolomDetail}}`,
    { nomor }
  );
}

/**
 * Seperti `ambilPesananByNomor`, tetapi batas waktu yang sudah lewat diterapkan
 * lebih dulu: pembayaran online ditutup, pesanan yang tidak ditangani dibatalkan.
 */
export async function ambilPesananSegar(nomor: string): Promise<DetailPesanan | null> {
  const p = await ambilPesananByNomor(nomor);
  if (!p) return p;
  const pembayaranLewat = p.payments.some(
    (b) => b.statusVerifikasi === "pending" && b.metode !== "transfer" && b.metode !== "tunai" && lewatTenggat(b)
  );
  if (!pembayaranLewat && !lewatBatasTangani(p)) return p;
  await sapuBatasWaktu(p._id);
  return ambilPesananByNomor(nomor);
}
