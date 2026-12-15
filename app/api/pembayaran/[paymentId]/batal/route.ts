import { GalatApi, rutePengguna } from "@/lib/api";
import { ambilPembayaran, putuskanPembayaran, selaraskanMidtrans } from "@/lib/payments";

/**
 * Batalkan pembayaran yang masih menunggu, misalnya untuk berganti metode.
 * Bila ternyata uangnya tetap masuk lewat Midtrans, webhook akan mencatatnya
 * sebagai valid, jadi pembayaran pelanggan tidak hilang.
 */
export const POST = rutePengguna<{ paymentId: string }>(
  { gagal: "Gagal membatalkan pembayaran" },
  async ({ params, user }) => {
    const p = await ambilPembayaran(params.paymentId);
    if (!p || (user.role !== "admin" && p.userId !== user._id)) {
      throw new GalatApi(404, "Pembayaran tidak ditemukan");
    }
    const status = await selaraskanMidtrans(p);
    if (status !== "pending") {
      throw new GalatApi(409, "Pembayaran ini sudah diproses. Muat ulang halaman.");
    }
    await putuskanPembayaran(p, { status: "kedaluwarsa", catatan: "Dibatalkan sebelum diproses" });
    return { status: "kedaluwarsa" };
  }
);
