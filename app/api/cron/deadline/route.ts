import { NextResponse } from "next/server";
import { ambilDeadline } from "@/lib/admin-data";
import { cronSah } from "@/lib/cron";

/** Daftar pesanan terlewat dan mendekati target, untuk penjadwal. */
export async function GET(request: Request) {
  if (!cronSah(request)) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 401 });
  }
  return NextResponse.json(await ambilDeadline());
}
