import { expect, it } from "vitest";
import { indeksKembali } from "@/components/situs/navigasi";

it("kembali ke baju yang tadi dibuka, bukan ke beranda", () => {
  expect(indeksKembali(["/", "/katalog", "/katalog/kemeja"], "/panduan-ukuran")).toBe(2);
  expect(indeksKembali(["/", "/profil-ukuran"], "/panduan-ukuran")).toBe(1);
  expect(indeksKembali(["/pesanan"], "/panduan-ukuran")).toBe(0);
});

it("melewati alamat yang sama dan memakai cadangan bila tidak ada asal yang pantas", () => {
  expect(indeksKembali(["/", "/katalog", "/katalog"], "/katalog")).toBe(0);
  expect(indeksKembali([], "/panduan-ukuran")).toBe(-1);
  expect(indeksKembali(["/pesanan"], "/pesanan-saya/KB-1")).toBe(-1);
  expect(indeksKembali(["/katalog", "/masuk"], "/akun")).toBe(-1);
});
