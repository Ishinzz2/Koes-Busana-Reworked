import { expect, it } from "vitest";
import { alamatKonten, periksaKonten, statusKonten } from "@/lib/konten";
import { buatKatalogContoh } from "@/data/contoh";

const lengkap = { name: "Kemeja", price: 150_000, category: { _ref: "kategori-pria" }, sizes: ["S", "M"] };
const isian = (d: object) => periksaKonten("product", { ...lengkap, ...d }).map((k) => k.isian);

it("menyebut isian wajib yang belum benar", () => {
  expect(isian({})).toEqual([]);
  expect(isian({ price: undefined })).toEqual([]);
  expect(isian({ price: -1 })).toEqual(["price"]);
  expect(periksaKonten("product", {}).map((k) => k.isian)).toEqual(["name", "category", "sizes"]);
  expect(isian({ tabelUkuran: [{}] })).toEqual(["tabelUkuran"]);
  expect(isian({ tabelUkuran: [{ ukuran: "XL" }] })).toEqual(["tabelUkuran"]);
  expect(isian({ tabelUkuran: [{ ukuran: "M", angka: [{ namaUkuran: "Lebar bahu" }] }] })).toEqual(["tabelUkuran"]);
  expect(isian({ tabelUkuran: [{ ukuran: "M", angka: [{ namaUkuran: "Lebar bahu", nilai: 44 }] }] })).toEqual([]);
  expect(periksaKonten("category", { title: "A" })).toHaveLength(1);
});

it("semua katalog contoh lolos pemeriksaan", () => {
  for (const d of buatKatalogContoh()) expect(periksaKonten(d._type, d), d._id).toEqual([]);
});

it("membedakan tampil, draf, dan tertahan", () => {
  const dasar = { adaDraf: false, adaTerbit: true, jumlahKurang: 0, dijual: true };
  const status = (x: Partial<Parameters<typeof statusKonten>[0]>) => {
    const { nada, singkat } = statusKonten({ ...dasar, ...x });
    return `${nada}: ${singkat}`;
  };
  expect(status({})).toBe("hijau: Di website");
  expect(status({ dijual: false })).toBe("abu: Disembunyikan");
  expect(status({ adaDraf: true })).toBe("oranye: Ada perubahan");
  expect(status({ adaDraf: true, adaTerbit: false })).toBe("oranye: Draf");
  expect(status({ adaDraf: true, adaTerbit: false, jumlahKurang: 2 })).toBe("merah: Tertahan");
  // Berhasil hanya setelah situs memastikan, bukan begitu tombol ditekan.
  expect(status({ tahap: "mengirim" })).toBe("biru: Mengirim…");
  expect(status({ tahap: "tertunda" })).toBe("oranye: Menyusul");
  expect(status({ tahap: "tampil" })).toBe("hijau: Di website");
  // Perubahan baru setelah tampil kembali berstatus belum tampil.
  expect(status({ tahap: "tampil", adaDraf: true })).toBe("oranye: Ada perubahan");
  expect(alamatKonten("category", "pria")).toBe("/katalog?kategori=pria");
});
