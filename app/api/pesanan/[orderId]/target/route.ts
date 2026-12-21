import { GalatApi, bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { formatTanggal, tanggalWib } from "@/lib/format";
import { notifikasiPesanan } from "@/lib/notify";
import { aturTarget } from "@/lib/pesanan-tulis";
import { tanggalIso, teks } from "@/lib/validation";

/** Atur target selesai dan catatan. Harga tidak ikut berubah. */
export const PUT = ruteAdmin<{ orderId: string }>(
  { gagal: "Gagal menyimpan target" },
  async ({ request, params }) => {
    const o = await bacaJson(request);
    const deadline = wajib(tanggalIso(o.deadline, "Target selesai"));
    if (deadline < tanggalWib()) throw new GalatApi(400, "Target selesai sudah lewat");
    const { nomorPesanan, berubah } = await aturTarget(params.orderId, {
      deadline,
      kesepakatan: wajib(teks(o.kesepakatan ?? "", { maks: 2000, label: "Catatan" })),
    });
    if (berubah) {
      await notifikasiPesanan({
        orderId: params.orderId,
        peristiwa: "target_ditetapkan",
        subjek: `Target selesai pesanan ${nomorPesanan}`,
        isi: `Pesanan ${nomorPesanan} ditargetkan selesai ${formatTanggal(deadline)}. Pantau tahapannya di halaman pesanan.`,
      });
    }
    return { ok: true };
  }
);
