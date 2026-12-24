import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, expect, it } from "vitest";
import { ambilProduk } from "@/lib/katalog";
import { ambilDetailProduk, simpanProduk } from "@/lib/produk-admin";

const folder: string[] = [];
beforeEach(() => {
  folder.push(mkdtempSync(path.join(tmpdir(), "koes-")));
  process.env.KOES_FOLDER_DATA = folder.at(-1);
});
afterAll(() => folder.forEach((f) => rmSync(f, { recursive: true, force: true })));

const ID = "produk-kemeja-linen-natural";

it("menyimpan ukuran, angka, dan bahan, lalu tampil di katalog", async () => {
  const { isian } = (await ambilDetailProduk(ID))!;
  expect(isian.kebutuhan.length).toBeGreaterThan(0);
  await simpanProduk(ID, {
    ...isian,
    harga: 199_000,
    warna: ["Biru tua"],
    tabelUkuran: [{ ukuran: "XXXL", angka: [{ namaUkuran: "Lingkar dada", nilai: 122.5 }] }],
    kebutuhan: [{ materialId: "privat.material.katun", jumlah: 2 }],
  });

  const katalog = await ambilProduk("kemeja-linen-natural");
  expect(katalog).toMatchObject({
    price: 199_000,
    warna: ["Biru tua"],
    sizes: ["XXXL"],
    tabelUkuran: [{ ukuran: "XXXL", angka: [{ namaUkuran: "Lingkar dada", nilai: 122.5 }] }],
  });
  expect((await ambilDetailProduk(ID))!.isian.kebutuhan).toEqual([
    { materialId: "privat.material.katun", jumlah: 2 },
  ]);
});

it("menghapus harga dan menolak bahan yang tidak ada", async () => {
  const { isian } = (await ambilDetailProduk(ID))!;
  await simpanProduk(ID, { ...isian, harga: null, warna: [] });
  expect((await ambilProduk("kemeja-linen-natural"))!.price ?? null).toBeNull();
  // Warna yang dikosongkan admin tidak kembali ke warna foto bawaan.
  expect((await ambilProduk("kemeja-linen-natural"))!.warna).toEqual([]);
  await expect(
    simpanProduk(ID, { ...isian, kebutuhan: [{ materialId: "tidak-ada", jumlah: 1 }] })
  ).rejects.toThrow("bahan");
});
