import { GalatApi, bacaJson, rutePengguna, wajib } from "@/lib/api";
import { bayarOnlineAktif } from "@/lib/midtrans";
import { mulaiBayarOnline } from "@/lib/payments";
import { satuDari, teks } from "@/lib/validation";

/** Mulai pembayaran QRIS atau GoPay; membalas URL halaman bayar. */
export const POST = rutePengguna(
  { gagal: "Gagal memulai pembayaran", batas: { aksi: "bayar-online", jumlah: 10, menit: 60 } },
  async ({ request, user }) => {
    if (!bayarOnlineAktif) {
      throw new GalatApi(503, "QRIS dan GoPay belum aktif. Gunakan transfer bank.");
    }
    const o = await bacaJson(request);
    return mulaiBayarOnline(user, {
      orderId: wajib(teks(o.orderId, { min: 1, maks: 120, label: "Pesanan" })),
      jenis: wajib(satuDari(o.jenis, ["dp", "pelunasan", "penuh"] as const, "Jenis")),
      metode: wajib(satuDari(o.metode, ["qris", "gopay"] as const, "Metode")),
    });
  }
);
