import { NextResponse } from "next/server";
import { GalatApi, bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { simpanResep, type BahanProduk } from "@/lib/produk-admin";
import { angka, objek, teks } from "@/lib/validation";

function bacaKebutuhan(nilai: unknown): BahanProduk[] {
  if (!Array.isArray(nilai) || nilai.length > 30) throw new GalatApi(400, "Bahan maksimal 30");
  const kebutuhan = nilai.map((mentah) => {
    const k = wajib(objek(mentah));
    return {
      materialId: wajib(teks(k.materialId, { min: 1, maks: 120, label: "Bahan" })),
      jumlah: wajib(angka(k.jumlah, { min: 0.01, maks: 10_000, label: "Kebutuhan bahan" })),
    };
  });
  if (new Set(kebutuhan.map((k) => k.materialId)).size !== kebutuhan.length) {
    throw new GalatApi(400, "Ada bahan yang dipilih dua kali");
  }
  return kebutuhan;
}

/** Bahan yang dipakai per potong. Data produk lainnya diedit lewat Studio. */
export const PUT = ruteAdmin<{ productId: string }>(
  { gagal: "Gagal menyimpan bahan" },
  async ({ request, params }) => {
    await simpanResep(params.productId, bacaKebutuhan((await bacaJson(request)).kebutuhan));
    return NextResponse.json({ ok: true });
  }
);
