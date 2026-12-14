import "server-only";
import { sanityServerClient } from "@/sanity/lib/server";
import { bacaJson, wajib } from "@/lib/api";
import type { Ukuran } from "@/lib/tipe";
import { satuDari, teks, ukuranBadan } from "@/lib/validation";

export type ProfilUkuran = {
  _id: string;
  namaPemakai: string;
  hubungan: string;
  catatan?: string | null;
  diperbarui: string;
  ukuran: Ukuran[];
};

export async function ambilProfilUkuran(userId: string): Promise<ProfilUkuran[]> {
  return sanityServerClient.fetch<ProfilUkuran[]>(
    `*[_type == "sizeProfile" && user._ref == $userId] | order(_createdAt asc) {
      _id, namaPemakai, hubungan, catatan, "diperbarui": _updatedAt,
      "ukuran": coalesce(ukuran[]{namaUkuran, nilai, satuan}, [])
    }`,
    { userId }
  );
}

export async function bacaProfilUkuran(request: Request) {
  const o = await bacaJson(request);
  const ukuran = wajib(ukuranBadan(o.ukuran));
  return {
    namaPemakai: wajib(teks(o.namaPemakai, { min: 2, maks: 80, label: "Nama pemakai" })),
    hubungan: wajib(
      satuDari(
        o.hubungan,
        ["sendiri", "anak", "pasangan", "keluarga", "lainnya"] as const,
        "Hubungan"
      )
    ),
    catatan: wajib(teks(o.catatan ?? "", { maks: 500, label: "Catatan" })),
    ukuran: ukuran.map((u) => ({ _key: crypto.randomUUID(), _type: "ukuran", ...u })),
  };
}
