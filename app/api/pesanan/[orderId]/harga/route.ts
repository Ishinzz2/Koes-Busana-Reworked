import { GalatApi, bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { formatRupiah, formatTanggal, tanggalWib } from "@/lib/format";
import { notifikasiPesanan } from "@/lib/notify";
import { tetapkanHarga } from "@/lib/pesanan-tulis";
import { angka, tanggalIso, teks } from "@/lib/validation";

/** Tetapkan harga pesanan yang memuat model konsultasi. */
export const POST = ruteAdmin<{ orderId: string }>(
  { gagal: "Gagal menyimpan harga" },
  async ({ request, params }) => {
    const o = await bacaJson(request);
    const rupiah = { maks: 1_000_000_000, bulat: true };
    const deadline = wajib(tanggalIso(o.deadline, "Target selesai"));
    if (deadline < tanggalWib()) throw new GalatApi(400, "Target selesai sudah lewat");

    const hasil = await tetapkanHarga(params.orderId, {
      totalHarga: wajib(angka(o.totalHarga, { ...rupiah, min: 1000, label: "Harga busana" })),
      ongkir: wajib(angka(o.ongkir ?? 0, { ...rupiah, min: 0, label: "Ongkos kirim" })),
      deadline,
      kesepakatan:
        o.kesepakatan === undefined
          ? null
          : wajib(teks(o.kesepakatan, { maks: 2000, label: "Kesepakatan" })),
    });

    await notifikasiPesanan({
      orderId: params.orderId,
      peristiwa: "harga_ditetapkan",
      subjek: `Harga pesanan ${hasil.nomorPesanan}`,
      isi: `Total pesanan ${hasil.nomorPesanan} adalah ${formatRupiah(hasil.totalTagihan)}, target selesai ${formatTanggal(deadline)}. Bayar DP ${formatRupiah(hasil.jumlahDP)} dari halaman pesanan agar jahitan bisa dimulai.`,
    });
    return hasil;
  }
);
