import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, expect, it } from "vitest";
import { AKUN_CONTOH, idUserDari } from "@/data/contoh";
import { ambilPesananByNomor } from "@/lib/pesanan-baca";
import { buatPesanan, type ItemMasukan } from "@/lib/pesanan-tulis";
import { ambilDetailProduk, simpanProduk } from "@/lib/produk-admin";

const folder: string[] = [];
beforeEach(() => {
  folder.push(mkdtempSync(path.join(tmpdir(), "koes-")));
  process.env.KOES_FOLDER_DATA = folder.at(-1);
});
afterAll(() => folder.forEach((f) => rmSync(f, { recursive: true, force: true })));

const ID = "produk-kemeja-polos-katun";
const pesan = (warna?: string) => {
  const item: ItemMasukan = { productId: ID, ukuran: "M", jumlah: 1, warna };
  return buatPesanan(idUserDari(AKUN_CONTOH.pelanggan.email), {
    namaPemesan: "Budi",
    noWhatsapp: "081200000002",
    pengambilan: "ambil",
    alamatKirim: null,
    alamatPenagihan: null,
    rencanaBayar: null,
    catatan: null,
    caraUkur: "standar",
    ukuranBadan: [],
    jadwalUkur: null,
    items: [item],
  });
};

it("menyimpan warna yang dipilih dan menolak warna yang tidak dijual", async () => {
  // Satu warna: tidak perlu dipilih.
  const satu = await pesan();
  expect((await ambilPesananByNomor(satu.nomorPesanan))!.items[0].warna).toBe("Biru");

  const { isian } = (await ambilDetailProduk(ID))!;
  await simpanProduk(ID, { ...isian, warna: ["Putih", "Hitam"], berat: 250, perawatan: "Cuci air dingin" });
  expect((await ambilDetailProduk(ID))!.isian).toMatchObject({ berat: 250, perawatan: "Cuci air dingin" });

  const dua = await pesan("Hitam");
  expect((await ambilPesananByNomor(dua.nomorPesanan))!.items[0].warna).toBe("Hitam");
  await expect(pesan()).rejects.toThrow("Pilih warna");
  await expect(pesan("Biru")).rejects.toThrow("Pilih warna");
});
