import { GalatApi, bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { ambilInvoice } from "@/lib/invoice";
import { statusTerminal } from "@/lib/order-status";
import { ambilPembayaran, putuskanPembayaran } from "@/lib/payments";
import { satuDari, teks } from "@/lib/validation";

/** Keputusan admin atas bukti transfer. */
export const POST = ruteAdmin<{ paymentId: string }>(
  { gagal: "Gagal memverifikasi pembayaran" },
  async ({ request, params, user }) => {
    const o = await bacaJson(request);
    const status = wajib(satuDari(o.status, ["valid", "ditolak"] as const, "Keputusan"));
    const alasan =
      status === "ditolak" ? wajib(teks(o.alasan, { min: 5, maks: 300, label: "Alasan" })) : null;

    const p = await ambilPembayaran(params.paymentId);
    if (!p) throw new GalatApi(404, "Pembayaran tidak ditemukan");
    if (p.midtransOrderId) {
      throw new GalatApi(409, "QRIS dan GoPay diverifikasi otomatis oleh Midtrans");
    }
    // Bukti yang masih menunggu saat pesanan dibatalkan tetap harus diputuskan,
    // supaya uang yang benar-benar masuk tercatat dan bisa dikembalikan.
    const buktiPesananBatal = p.orderStatus === "dibatalkan" && p.statusVerifikasi === "pending";
    if (statusTerminal(p.orderStatus ?? "") && !buktiPesananBatal) {
      throw new GalatApi(409, "Pesanan sudah final, pembayaran tidak bisa diubah");
    }
    // Salah klik "Valid" masih bisa ditarik; keputusan lain bersifat final.
    const boleh =
      p.statusVerifikasi === "pending" || (p.statusVerifikasi === "valid" && status === "ditolak");
    if (!boleh) throw new GalatApi(409, "Pembayaran ini sudah diputuskan");
    if (p.statusVerifikasi === "valid" && (await ambilInvoice(p.orderId))?.jumlahDikembalikan) {
      throw new GalatApi(409, "Sudah ada dana yang dikembalikan, jadi pembayaran ini tidak bisa ditarik");
    }

    await putuskanPembayaran(p, { status, alasan, adminId: user._id });
    return { status };
  }
);
