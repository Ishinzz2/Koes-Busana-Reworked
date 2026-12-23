import { NextResponse } from "next/server";
import { sapuBatasWaktu } from "@/lib/batal-otomatis";
import { cronSah } from "@/lib/cron";
import { logger } from "@/lib/logger";
import { emailProviderSiap } from "@/lib/outbox";
import { prosesOutbox } from "@/lib/outbox-kirim";

/**
 * Tutup pembayaran dan batalkan pesanan yang lewat batas waktu, ingatkan admin, lalu
 * kirim email yang tertunda. Dipanggil tiap jam oleh GitHub Actions
 * (.github/workflows/tiap-jam.yml), dan harian oleh Vercel sebagai cadangan
 * (vercel.json, 01.00 UTC = 08.00 WIB). Aman dipanggil berulang kali.
 */
export async function GET(request: Request) {
  if (!cronSah(request)) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 401 });
  }
  const batas = await sapuBatasWaktu().catch(() => null);
  if (!emailProviderSiap()) return NextResponse.json({ batas, dilewati: "RESEND_API_KEY kosong" });
  try {
    return NextResponse.json({ batas, ...(await prosesOutbox()) });
  } catch (galat) {
    logger.error("Outbox gagal diproses", {
      pesan: galat instanceof Error ? galat.message : String(galat),
    });
    return NextResponse.json({ error: "Outbox gagal diproses" }, { status: 500 });
  }
}
