import { NextResponse } from "next/server";
import { idPrivat } from "@/sanity/lib/privat";
import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi, bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { tanggalWib } from "@/lib/format";
import { angka, teks } from "@/lib/validation";

/** Catat pengeluaran operasional untuk perhitungan laba bersih. */
export const POST = ruteAdmin({ gagal: "Gagal mencatat pengeluaran" }, async ({ request }) => {
  const o = await bacaJson(request);
  const tanggal = wajib(teks(o.tanggal, { min: 10, maks: 10, label: "Tanggal" }));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || tanggal > tanggalWib()) {
    throw new GalatApi(400, "Tanggal tidak valid atau masih di masa depan");
  }
  const kategori = wajib(teks(o.kategori, { min: 2, maks: 60, label: "Kategori" }));
  const jumlah = wajib(angka(o.jumlah, { min: 1, maks: 1_000_000_000, bulat: true, label: "Jumlah" }));
  const catatan = o.catatan ? wajib(teks(o.catatan, { maks: 300, label: "Catatan" })) || undefined : undefined;

  const id = idPrivat("expense");
  await sanityServerClient.create({
    _id: id,
    _type: "expense",
    tanggal,
    kategori,
    jumlah,
    catatan,
    createdAt: new Date().toISOString(),
  });
  return NextResponse.json({ _id: id }, { status: 201 });
});
