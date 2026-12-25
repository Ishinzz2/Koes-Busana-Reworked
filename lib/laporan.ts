import "server-only";
import { sanityServerClient } from "@/sanity/lib/server";
import {
  hitungLaporan,
  rentangIso,
  type PembayaranLaporan,
  type PengeluaranLaporan,
  type PesananLaporan,
} from "@/lib/laporan-hitung";

export type Periode = { dari: string; sampai: string };

/** Data laporan penjualan untuk periode (tanggal WIB, inklusif). */
export async function ambilLaporan(periode: Periode) {
  const { mulai, akhir } = rentangIso(periode);
  const p = { mulai, akhir, dari: periode.dari, sampai: periode.sampai };
  const [selesai, kasMasuk, pengeluaran, pesananBaru, dibatalkan, sisaAktif, kembali] = await Promise.all([
    // Penjualan diakui saat serah terima, bukan saat pesanan dibuat.
    sanityServerClient.fetch<PesananLaporan[]>(
      `*[_type == "handover" && tanggalSerah >= $mulai && tanggalSerah <= $akhir] | order(tanggalSerah asc) {
        tanggalSerah,
        "_id": order._ref,
        "nomorPesanan": order->nomorPesanan,
        "namaPemesan": order->namaPemesan,
        "totalHarga": coalesce(order->totalHarga, 0),
        "ongkir": coalesce(order->ongkir, 0),
        "items": *[_type == "orderItem" && order._ref == ^.order._ref]{ "nama": namaProdukSnapshot, jumlah },
        "bahan": *[_type == "stockMutation" && jenis == "pemakaian" && order._ref == ^.order._ref]{
          jumlah, "hargaPerSatuan": coalesce(material->hargaPerSatuan, 0)
        }
      }`,
      p
    ),
    sanityServerClient.fetch<PembayaranLaporan[]>(
      `*[_type == "payment" && statusVerifikasi == "valid"
        && coalesce(diverifikasiAt, dibayarAt) >= $mulai && coalesce(diverifikasiAt, dibayarAt) <= $akhir]{ metode, jumlah }`,
      p
    ),
    sanityServerClient.fetch<PengeluaranLaporan[]>(
      `*[_type == "expense" && tanggal >= $dari && tanggal <= $sampai] | order(tanggal desc) {
        _id, tanggal, kategori, jumlah, catatan
      }`,
      p
    ),
    sanityServerClient.fetch<number>(
      `count(*[_type == "order" && tanggalPesan >= $mulai && tanggalPesan <= $akhir])`,
      p
    ),
    sanityServerClient.fetch<number>(
      `count(*[_type == "statusHistory" && status == "dibatalkan" && changedAt >= $mulai && changedAt <= $akhir])`,
      p
    ),
    sanityServerClient.fetch<number[]>(
      `*[_type == "invoice" && !(order->status in ["selesai", "dibatalkan"])].sisaTagihan`
    ),
    sanityServerClient.fetch<number[]>(
      `*[_type == "pengembalian" && tanggal >= $dari && tanggal <= $sampai].jumlah`,
      p
    ),
  ]);

  const hasil = hitungLaporan({
    selesai,
    kasMasuk,
    dikembalikan: kembali.reduce((n, j) => n + (j ?? 0), 0),
    pengeluaran,
    pesananBaru,
    dibatalkan,
    piutang: sisaAktif.reduce((n, s) => n + Math.max(0, s ?? 0), 0),
  });
  return { hasil, selesai, pengeluaran };
}
