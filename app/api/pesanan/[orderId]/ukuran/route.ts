import { NextResponse } from "next/server";
import { GalatApi, bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { catatUkuran } from "@/lib/pesanan-tulis";
import { ukuranBadan } from "@/lib/validation";

/** Catat atau perbaiki ukuran badan pelanggan. */
export const PUT = ruteAdmin<{ orderId: string }>(
  { gagal: "Gagal menyimpan ukuran" },
  async ({ request, params }) => {
    const ukuran = wajib(ukuranBadan((await bacaJson(request)).ukuran));
    if (ukuran.length === 0) throw new GalatApi(400, "Isi minimal satu ukuran badan");
    await catatUkuran(params.orderId, ukuran);
    return NextResponse.json({ ok: true });
  }
);
