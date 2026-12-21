import { NextResponse } from "next/server";
import { idPrivat } from "@/sanity/lib/privat";
import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi, bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { angka, teks } from "@/lib/validation";

/** Tambah bahan baku baru dengan nama, warna, dan satuan bebas. */
export const POST = ruteAdmin({ gagal: "Gagal menambah bahan" }, async ({ request }) => {
  const o = await bacaJson(request);
  const nama = wajib(teks(o.nama, { min: 2, maks: 120, label: "Nama bahan" }));
  const warna = wajib(teks(o.warna, { min: 1, maks: 80, label: "Warna" }));
  const satuan = wajib(teks(o.satuan, { min: 1, maks: 30, label: "Satuan" })).toLowerCase();
  const stokAwal = wajib(angka(o.stokAwal ?? 0, { min: 0, maks: 100_000, label: "Stok awal" }));
  const batasMinimum = wajib(angka(o.batasMinimum ?? 0, { min: 0, maks: 100_000, label: "Batas minimum" }));
  const hargaPerSatuan = wajib(
    angka(o.hargaPerSatuan ?? 0, { min: 0, maks: 100_000_000, bulat: true, label: "Harga per satuan" })
  );

  const kembar = await sanityServerClient.fetch<string | null>(
    `*[_type == "material" && lower(nama) == lower($nama) && lower(warna) == lower($warna)][0]._id`,
    { nama, warna }
  );
  if (kembar) throw new GalatApi(409, `${nama} warna ${warna} sudah ada. Catat stoknya lewat mutasi.`);

  const id = idPrivat("material");
  const sekarang = new Date().toISOString();
  const tx = sanityServerClient.transaction();
  tx.create({ _id: id, _type: "material", nama, warna, satuan, stokSaatIni: stokAwal, batasMinimum, hargaPerSatuan });
  if (stokAwal > 0) {
    tx.create({
      _id: idPrivat("stockMutation"),
      _type: "stockMutation",
      material: { _type: "reference", _ref: id },
      jenis: "masuk",
      jumlah: stokAwal,
      catatan: "Stok awal saat bahan ditambahkan",
      createdAt: sekarang,
    });
  }
  await tx.commit();
  return NextResponse.json({ _id: id }, { status: 201 });
});
