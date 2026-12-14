import { bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { labelStatus } from "@/lib/admin-labels";
import { notifikasiPesanan } from "@/lib/notify";
import { STATUS_PESANAN } from "@/lib/order-status";
import { ubahStatus } from "@/lib/pesanan-tulis";
import { satuDari, teks } from "@/lib/validation";

export const POST = ruteAdmin<{ orderId: string }>(
  { gagal: "Gagal mengubah status pesanan" },
  async ({ request, params, user }) => {
    const o = await bacaJson(request);
    const status = wajib(satuDari(o.status, STATUS_PESANAN, "Status"));
    const catatan = o.catatan ? wajib(teks(o.catatan, { maks: 500, label: "Catatan" })) : null;
    const { nomorPesanan } = await ubahStatus(params.orderId, {
      status,
      catatan,
      adminId: user._id,
      paksaStok: o.paksaStok === true,
    });
    await notifikasiPesanan({
      orderId: params.orderId,
      peristiwa: "status_berubah",
      subjek: `Pesanan ${nomorPesanan}: ${labelStatus[status]}`,
      isi: [`Status pesanan ${nomorPesanan} sekarang: ${labelStatus[status]}.`, catatan]
        .filter(Boolean)
        .join("\n"),
    });
    return { status };
  }
);
