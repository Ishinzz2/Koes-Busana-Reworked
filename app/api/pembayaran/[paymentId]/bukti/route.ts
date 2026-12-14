import { GalatApi, rutePengguna } from "@/lib/api";
import { bacaBukti } from "@/lib/berkas";
import { ambilPembayaran } from "@/lib/payments";

/** Tampilkan bukti bayar, hanya untuk pemilik pesanan dan admin. */
export const GET = rutePengguna<{ paymentId: string }>(
  { gagal: "Gagal membuka bukti pembayaran" },
  async ({ params, user }) => {
    const p = await ambilPembayaran(params.paymentId);
    const boleh = p && (user.role === "admin" || p.userId === user._id);
    const berkas = boleh && p.buktiKunci ? await bacaBukti(p.buktiKunci) : null;
    if (!berkas) throw new GalatApi(404, "Bukti pembayaran tidak ditemukan");
    return new Response(berkas.isi, {
      headers: {
        "Content-Type": berkas.mime,
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
      },
    });
  }
);
