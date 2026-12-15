import { bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { notifikasiPesanan } from "@/lib/notify";
import { ubahStatus } from "@/lib/pesanan-tulis";
import { satuDari, teks } from "@/lib/validation";

export const POST = ruteAdmin<{ orderId: string }>(
  { gagal: "Gagal mencatat serah terima" },
  async ({ request, params, user }) => {
    const o = await bacaJson(request);
    const metode = wajib(satuDari(o.metode, ["ambil", "kirim"] as const, "Metode"));
    const dikirim = metode === "kirim";
    const kurir = dikirim ? wajib(teks(o.kurir, { min: 2, maks: 60, label: "Kurir" })) : null;
    const nomorResi = dikirim
      ? wajib(teks(o.nomorResi, { min: 3, maks: 60, label: "Nomor resi" }))
      : null;

    const { nomorPesanan } = await ubahStatus(params.orderId, {
      status: "selesai",
      catatan: dikirim ? `Dikirim lewat ${kurir}, resi ${nomorResi}` : "Diambil di toko",
      adminId: user._id,
      serahTerima: { metode, kurir, nomorResi },
    });
    await notifikasiPesanan({
      orderId: params.orderId,
      peristiwa: "pesanan_selesai",
      subjek: `Pesanan ${nomorPesanan} selesai`,
      isi: dikirim
        ? `Pesanan ${nomorPesanan} sudah dikirim lewat ${kurir}. Nomor resi: ${nomorResi}.`
        : `Pesanan ${nomorPesanan} sudah diambil di toko. Terima kasih.`,
    });
    return { status: "selesai" };
  }
);
