import { GalatApi, rutePengguna } from "@/lib/api";
import { ambilPembayaran, selaraskanMidtrans } from "@/lib/payments";

/** Cek ulang status pembayaran online ke Midtrans. */
export const POST = rutePengguna<{ paymentId: string }>(
  { gagal: "Status belum bisa diperiksa. Coba lagi.", batas: { aksi: "periksa-bayar", jumlah: 30, menit: 10 } },
  async ({ params, user }) => {
    const p = await ambilPembayaran(params.paymentId);
    if (!p || (user.role !== "admin" && p.userId !== user._id)) {
      throw new GalatApi(404, "Pembayaran tidak ditemukan");
    }
    return { status: await selaraskanMidtrans(p) };
  }
);
