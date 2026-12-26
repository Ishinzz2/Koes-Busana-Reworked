import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { GalatApi, bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { simpanProduk, type BahanProduk } from "@/lib/produk-admin";
import { KELOMPOK_UKURAN, type BarisTabelUkuran } from "@/lib/ukuran";
import { angka, objek, satuDari, teks } from "@/lib/validation";
import { NAMA_WARNA } from "@/lib/warna";

function daftar(nilai: unknown, maks: number, label: string): Record<string, unknown>[] {
  if (!Array.isArray(nilai) || nilai.length > maks) throw new GalatApi(400, `${label} maksimal ${maks}`);
  return nilai.map((n) => wajib(objek(n)));
}

function tolakKembar(nilai: string[], pesan: string) {
  if (new Set(nilai.map((n) => n.toLowerCase())).size !== nilai.length) throw new GalatApi(400, pesan);
}

function bacaTabel(nilai: unknown): BarisTabelUkuran[] {
  const tabel = daftar(nilai, 15, "Pilihan ukuran").map((b) => {
    const ukuran = wajib(teks(b.ukuran, { min: 1, maks: 20, label: "Nama ukuran" }));
    return {
      ukuran,
      angka: daftar(b.angka, 20, `Angka ukuran ${ukuran}`).map((a) => {
        const namaUkuran = wajib(teks(a.namaUkuran, { min: 2, maks: 80, label: "Titik ukur" }));
        return {
          namaUkuran,
          nilai: wajib(angka(a.nilai, { min: 1, maks: 500, label: `${namaUkuran} ukuran ${ukuran}` })),
        };
      }),
    };
  });
  tolakKembar(tabel.map((b) => b.ukuran), "Ada nama ukuran yang sama");
  return tabel;
}

function bacaKebutuhan(nilai: unknown): BahanProduk[] {
  const kebutuhan = daftar(nilai, 30, "Bahan").map((k) => ({
    materialId: wajib(teks(k.materialId, { min: 1, maks: 120, label: "Bahan" })),
    jumlah: wajib(angka(k.jumlah, { min: 0.01, maks: 10_000, label: "Kebutuhan bahan" })),
  }));
  tolakKembar(kebutuhan.map((k) => k.materialId), "Ada bahan yang dipilih dua kali");
  return kebutuhan;
}

function bacaWarna(nilai: unknown): string[] {
  if (!Array.isArray(nilai) || nilai.length > NAMA_WARNA.length) throw new GalatApi(400, "Warna tidak valid");
  const warna = nilai.map((w) => wajib(satuDari(w, NAMA_WARNA, "Warna")));
  tolakKembar(warna, "Ada warna yang dipilih dua kali");
  return warna;
}

/** Ubah detail produk: data umum, pilihan ukuran, angka ukuran, dan bahan. */
export const PUT = ruteAdmin<{ productId: string }>(
  { gagal: "Gagal menyimpan produk" },
  async ({ request, params }) => {
    const o = await bacaJson(request);
    if (typeof o.tersedia !== "boolean") throw new GalatApi(400, "Status tersedia tidak valid");
    const { slug } = await simpanProduk(params.productId, {
      nama: wajib(teks(o.nama, { min: 2, maks: 100, label: "Nama produk" })),
      deskripsi: wajib(teks(o.deskripsi, { maks: 2000, label: "Deskripsi" })),
      harga:
        o.harga === null
          ? null
          : wajib(angka(o.harga, { min: 0, maks: 1_000_000_000, bulat: true, label: "Harga" })),
      kategoriId: o.kategoriId ? wajib(teks(o.kategoriId, { maks: 120, label: "Kategori" })) : null,
      jenis: wajib(teks(o.jenis, { maks: 60, label: "Jenis busana" })),
      kelompokUkuran: wajib(satuDari(o.kelompokUkuran, KELOMPOK_UKURAN, "Ukuran yang dibutuhkan")),
      bahan: wajib(teks(o.bahan, { maks: 120, label: "Keterangan bahan" })),
      warna: bacaWarna(o.warna),
      berat:
        o.berat === null ? null : wajib(angka(o.berat, { min: 1, maks: 20_000, bulat: true, label: "Berat" })),
      perawatan: wajib(teks(o.perawatan, { maks: 200, label: "Cara merawat" })),
      pengerjaan: wajib(teks(o.pengerjaan, { maks: 60, label: "Estimasi pengerjaan" })),
      tersedia: o.tersedia,
      tabelUkuran: bacaTabel(o.tabelUkuran),
      kebutuhan: bacaKebutuhan(o.kebutuhan),
    });
    for (const alamat of ["/", "/katalog", "/pesanan", `/katalog/${slug}`]) revalidatePath(alamat);
    return NextResponse.json({ ok: true });
  }
);
