import { NextResponse } from "next/server";
import { logger } from "@/lib/logger";
import { tandaTanganSah } from "@/lib/midtrans";
import { ambilPembayaranMidtrans, selaraskanMidtrans } from "@/lib/payments";

/**
 * Webhook Midtrans. Daftarkan `https://<domain>/api/pembayaran/midtrans` di
 * Dashboard Midtrans > Settings > Payment > Notification URL.
 *
 * Tidak memakai pembungkus rute karena pengirimnya server Midtrans: tanpa
 * Origin dan tanpa sesi. Keasliannya dijaga tanda tangan, lalu status dibaca
 * ulang langsung dari API Midtrans.
 */
export async function POST(request: Request) {
  const isi = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!isi || !tandaTanganSah(isi)) {
    logger.warn("Webhook Midtrans ditolak: tanda tangan tidak sah");
    return NextResponse.json({ error: "Tanda tangan tidak sah" }, { status: 403 });
  }
  try {
    const pembayaran = await ambilPembayaranMidtrans(String(isi.order_id));
    // Balas 200 untuk transaksi tak dikenal (mis. tombol uji di dashboard)
    // agar Midtrans tidak mengirim ulang terus-menerus.
    if (!pembayaran) return NextResponse.json({ ok: true, diabaikan: true });
    return NextResponse.json({ ok: true, status: await selaraskanMidtrans(pembayaran) });
  } catch (galat) {
    logger.error("Webhook Midtrans gagal diproses", {
      pesan: galat instanceof Error ? galat.message : String(galat),
    });
    // 500 membuat Midtrans mencoba lagi nanti.
    return NextResponse.json({ error: "Gagal memproses notifikasi" }, { status: 500 });
  }
}
