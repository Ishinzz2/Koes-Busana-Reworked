import { GalatApi, bacaJson, rutePengguna, wajib } from "@/lib/api";
import { simulasiBayar } from "@/lib/midtrans";
import { ambilPembayaran, putuskanPembayaran } from "@/lib/payments";
import { satuDari } from "@/lib/validation";

/** Hasil bayar tiruan. Hanya hidup di mode lokal tanpa kunci Midtrans. */
export const POST = rutePengguna<{ paymentId: string }>(
  { gagal: "Simulasi gagal" },
  async ({ request, params, user }) => {
    if (!simulasiBayar) throw new GalatApi(404, "Tidak ditemukan");
    const hasil = wajib(
      satuDari((await bacaJson(request)).hasil, ["valid", "ditolak", "kedaluwarsa"] as const, "Hasil")
    );
    const p = await ambilPembayaran(params.paymentId);
    if (!p?.midtransOrderId || p.userId !== user._id || p.statusVerifikasi !== "pending") {
      throw new GalatApi(404, "Pembayaran tidak ditemukan atau sudah diproses");
    }
    await putuskanPembayaran(p, {
      status: hasil,
      alasan: hasil === "ditolak" ? "Pembayaran ditolak penyedia (simulasi)." : null,
      catatan: "Simulasi mode lokal",
    });
    return { nomorPesanan: p.nomorPesanan };
  }
);
