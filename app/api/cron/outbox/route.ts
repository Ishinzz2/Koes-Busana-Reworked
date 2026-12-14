import { NextResponse } from "next/server";
import { cronSah } from "@/lib/cron";
import { logger } from "@/lib/logger";
import { emailProviderSiap } from "@/lib/outbox";
import { prosesOutbox } from "@/lib/outbox-kirim";

/** Kirim ulang email yang tertunda. Dijadwalkan di vercel.json. */
export async function GET(request: Request) {
  if (!cronSah(request)) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 401 });
  }
  if (!emailProviderSiap()) return NextResponse.json({ dilewati: "RESEND_API_KEY kosong" });
  try {
    return NextResponse.json(await prosesOutbox());
  } catch (galat) {
    logger.error("Outbox gagal diproses", {
      pesan: galat instanceof Error ? galat.message : String(galat),
    });
    return NextResponse.json({ error: "Outbox gagal diproses" }, { status: 500 });
  }
}
