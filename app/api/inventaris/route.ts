import { NextResponse } from "next/server";
import { idPrivat } from "@/sanity/lib/privat";
import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi, bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { rujuk } from "@/lib/kunci";
import { angka, satuDari, teks } from "@/lib/validation";

/** Catat mutasi stok. Koreksi menetapkan jumlah akhir hasil hitung fisik. */
export const POST = ruteAdmin(
  { gagal: "Gagal mencatat mutasi stok" },
  async ({ request }) => {
    const o = await bacaJson(request);
    const materialId = wajib(teks(o.material, { min: 1, maks: 120, label: "Bahan" }));
    const jenis = wajib(satuDari(o.jenis, ["masuk", "pemakaian", "koreksi"] as const, "Jenis mutasi"));
    const jumlah = wajib(
      angka(o.jumlah, { min: jenis === "koreksi" ? 0 : 0.01, maks: 100_000, label: "Jumlah" })
    );
    const catatan = o.catatan ? wajib(teks(o.catatan, { maks: 300, label: "Catatan" })) : undefined;

    const bahan = await sanityServerClient.fetch<{
      _id: string;
      _rev: string;
      stokSaatIni?: number;
    } | null>(`*[_type == "material" && _id == $id][0]{_id, _rev, stokSaatIni}`, { id: materialId });
    if (!bahan) throw new GalatApi(404, "Bahan tidak ditemukan");

    const lama = bahan.stokSaatIni ?? 0;
    if (jenis === "pemakaian" && jumlah > lama) {
      throw new GalatApi(409, `Stok tercatat hanya ${lama}. Pakai koreksi bila hitungan fisik berbeda.`);
    }
    const baru =
      Math.round((jenis === "masuk" ? lama + jumlah : jenis === "pemakaian" ? lama - jumlah : jumlah) * 100) / 100;

    const tx = sanityServerClient.transaction();
    tx.create({
      _id: idPrivat("stockMutation"),
      _type: "stockMutation",
      material: rujuk(materialId),
      jenis,
      jumlah: jenis === "koreksi" ? Math.round((jumlah - lama) * 100) / 100 : jumlah,
      catatan,
      createdAt: new Date().toISOString(),
    });
    tx.patch(materialId, (p) => p.ifRevisionId(bahan._rev).set({ stokSaatIni: baru }));
    try {
      await tx.commit();
    } catch {
      throw new GalatApi(409, "Stok baru saja berubah. Muat ulang lalu coba lagi.");
    }
    return NextResponse.json({ stokSaatIni: baru }, { status: 201 });
  }
);
