import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, expect, it } from "vitest";
import { ambilProduk } from "@/lib/katalog";
import { ambilDetailProduk, ambilKategoriAdmin, simpanResep } from "@/lib/produk-admin";
import { tautanBuatStudio, tautanEditStudio } from "@/lib/studio";
import { sanityServerClient } from "@/sanity/lib/server";
import { productType } from "@/sanity/schemaTypes/product";

const folder: string[] = [];
beforeEach(() => {
  folder.push(mkdtempSync(path.join(tmpdir(), "koes-")));
  process.env.KOES_FOLDER_DATA = folder.at(-1);
});
afterAll(() => folder.forEach((f) => rmSync(f, { recursive: true, force: true })));

const ID = "produk-kemeja-linen-natural";

it("menampilkan perubahan dari Studio di panel admin dan katalog", async () => {
  await sanityServerClient
    .patch(ID)
    .set({
      price: 199_000,
      warna: ["Biru tua"],
      berat: 250,
      sizes: ["XXXL"],
      tabelUkuran: [{ ukuran: "XXXL", angka: [{ namaUkuran: "Lingkar dada", nilai: 122.5 }] }],
    })
    .commit();
  const ukuran = [{ ukuran: "XXXL", angka: [{ namaUkuran: "Lingkar dada", nilai: 122.5 }] }];
  expect(await ambilProduk("kemeja-linen-natural")).toMatchObject({
    price: 199_000,
    warna: ["Biru tua"],
    sizes: ["XXXL"],
    tabelUkuran: ukuran,
  });
  expect((await ambilDetailProduk(ID))!.isian).toMatchObject({
    harga: 199_000,
    kategori: "Pria",
    warna: ["Biru tua"],
    berat: 250,
    foto: [],
    adaVideo: false,
    tabelUkuran: ukuran,
  });

  // Harga kosong berarti konsultasi, dan warna kosong tidak kembali ke warna foto bawaan.
  await sanityServerClient.patch(ID).set({ warna: [] }).unset(["price"]).commit();
  const kosong = (await ambilProduk("kemeja-linen-natural"))!;
  expect(kosong.price ?? null).toBeNull();
  expect(kosong.warna).toEqual([]);
});

it("mengganti bahan per potong dan menolak bahan yang tidak ada", async () => {
  expect((await ambilDetailProduk(ID))!.isian.kebutuhan.length).toBeGreaterThan(0);
  const baru = [{ materialId: "privat.material.katun", jumlah: 2 }];
  await simpanResep(ID, baru);
  expect((await ambilDetailProduk(ID))!.isian.kebutuhan).toEqual(baru);
  await expect(simpanResep(ID, [{ materialId: "tidak-ada", jumlah: 1 }])).rejects.toThrow("bahan");
  expect((await ambilDetailProduk(ID))!.isian.kebutuhan).toEqual(baru);
});

it("menghitung produk di setiap kategori", async () => {
  const kategori = await ambilKategoriAdmin();
  expect(kategori.map((k) => [k.judul, k.jumlahProduk])).toEqual([
    ["Pria", 5],
    ["Wanita", 2],
    ["Anak", 2],
    ["Seragam", 2],
  ]);
});

it("tautan edit menunjuk kolom yang ada di Studio", () => {
  expect(tautanEditStudio("product", "produk-a", "price")).toBe(
    "/studio/intent/edit/id=produk-a;type=product;path=price/"
  );
  expect(tautanBuatStudio("category")).toBe("/studio/intent/create/template=category;type=category/");
  const halaman = readFileSync("app/admin/produk/[productId]/page.tsx", "utf8");
  const dipakai = [...halaman.matchAll(/edit\("(\w+)"/g)].map((m) => m[1]);
  const kolom = productType.fields.map((k) => k.name);
  expect(dipakai.length).toBeGreaterThan(0);
  for (const d of dipakai) expect(kolom).toContain(d);
});
