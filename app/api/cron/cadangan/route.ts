import { NextResponse } from "next/server";
import { cadangkanDatabase } from "@/lib/cadangan";
import { cronSah } from "@/lib/cron";
import { laporkanGalat } from "@/lib/lapor-galat";
import { logger } from "@/lib/logger";

/** Cadangan harian database, dipanggil Vercel Cron (vercel.json). */
export async function GET(request: Request) {
  if (!cronSah(request)) return NextResponse.json({ error: "Akses ditolak" }, { status: 401 });
  try {
    return NextResponse.json(await cadangkanDatabase());
  } catch (galat) {
    logger.error("Cadangan database gagal", { pesan: galat instanceof Error ? galat.message : String(galat) });
    await laporkanGalat("Cadangan database", galat);
    return NextResponse.json({ error: "Cadangan gagal" }, { status: 500 });
  }
}
