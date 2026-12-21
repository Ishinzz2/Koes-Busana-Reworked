import { NextResponse } from "next/server";
import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi, bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { angka } from "@/lib/validation";

/** Ubah harga beli dan batas minimum. Stok hanya berubah lewat mutasi. */
export const PATCH = ruteAdmin<{ materialId: string }>(
  { gagal: "Gagal menyimpan bahan" },
  async ({ request, params }) => {
    const o = await bacaJson(request);
    const batasMinimum = wajib(angka(o.batasMinimum, { min: 0, maks: 100_000, label: "Batas minimum" }));
    const hargaPerSatuan = wajib(
      angka(o.hargaPerSatuan, { min: 0, maks: 100_000_000, bulat: true, label: "Harga per satuan" })
    );
    const ada = await sanityServerClient.fetch<string | null>(
      `*[_type == "material" && _id == $id][0]._id`,
      { id: params.materialId }
    );
    if (!ada) throw new GalatApi(404, "Bahan tidak ditemukan");
    await sanityServerClient.patch(params.materialId).set({ batasMinimum, hargaPerSatuan }).commit();
    return NextResponse.json({ ok: true });
  }
);
