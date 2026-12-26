import { describe, expect, it } from "vitest";
import { buatDataContoh } from "@/data/contoh";
import { idPrivat, pastikanIdPrivat, tipePublik } from "@/sanity/lib/privat";
import { schemaTypes } from "@/sanity/schemaTypes";

describe("dokumen privat", () => {
  it("memberi _id bertitik pada dokumen tanpa _id", () => {
    expect(pastikanIdPrivat({ _type: "order" })).toHaveProperty(
      "_id",
      expect.stringMatching(/^privat\.order\./)
    );
  });

  it("menolak _id publik untuk data pelanggan", () => {
    expect(() => pastikanIdPrivat({ _type: "payment", _id: "payment-1" })).toThrow();
  });

  it("membiarkan produk dan kategori tetap publik", () => {
    expect(pastikanIdPrivat({ _type: "product", _id: "produk-1" })._id).toBe("produk-1");
  });

  it("hanya memakai karakter yang diterima Sanity", () => {
    expect(idPrivat("invoice")).toMatch(/^[a-zA-Z0-9._-]{1,128}$/);
  });

  it("menjaga setiap dokumen contoh di luar katalog tetap privat", () => {
    for (const d of buatDataContoh()) {
      expect(tipePublik(d._type) || d._id.startsWith("privat."), d._id).toBe(true);
    }
  });

  it("hanya membuka konten katalog dan beranda ke publik", () => {
    expect(schemaTypes.map((t) => t.name).filter(tipePublik).sort()).toEqual(["beranda", "category", "product"]);
  });
});
