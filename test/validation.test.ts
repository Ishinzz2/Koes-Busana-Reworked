import { describe, expect, it } from "vitest";
import {
  angka,
  email,
  nomorWa,
  objek,
  satuDari,
  tanggalIso,
  teks,
  url,
} from "@/lib/validation";

describe("teks", () => {
  it("mengembalikan teks yang di-trim", () => {
    expect(teks("  halo  ", { label: "X" })).toEqual({
      ok: true,
      data: "halo",
    });
  });

  it("menolak non-string", () => {
    expect(teks(42, { label: "X" }).ok).toBe(false);
  });

  it("menolak di bawah min dan di atas maks", () => {
    expect(teks("a", { min: 2, label: "X" }).ok).toBe(false);
    expect(teks("abcdef", { maks: 3, label: "X" }).ok).toBe(false);
  });
});

describe("angka", () => {
  it("menerima angka normal", () => {
    expect(angka(5, { min: 0, label: "X" })).toEqual({ ok: true, data: 5 });
  });

  it("menolak NaN dan Infinity", () => {
    expect(angka(NaN, { label: "X" }).ok).toBe(false);
    expect(angka(Infinity, { label: "X" }).ok).toBe(false);
  });

  it("menegakkan min dan maks", () => {
    expect(angka(-1, { min: 0, label: "X" }).ok).toBe(false);
    expect(angka(101, { maks: 100, label: "X" }).ok).toBe(false);
  });

  it("menolak non-bulat saat bulat diset", () => {
    expect(angka(1.5, { bulat: true, label: "X" }).ok).toBe(false);
  });
});

describe("email", () => {
  it("menerima email valid dan menurunkan huruf besar", () => {
    expect(email("Orang@Contoh.ID")).toEqual({
      ok: true,
      data: "orang@contoh.id",
    });
  });

  it("menolak format tidak valid", () => {
    expect(email("bukan-email").ok).toBe(false);
    expect(email("a@b").ok).toBe(false);
  });
});

describe("nomorWa", () => {
  it("mengambil digit saja dan menerima 9-15 digit", () => {
    expect(nomorWa(" 6281-2345-6789 ")).toEqual({
      ok: true,
      data: "628123456789",
    });
  });

  it("menolak panjang di luar 9-15", () => {
    expect(nomorWa("081").ok).toBe(false);
    expect(nomorWa("1234567890123456").ok).toBe(false);
  });
});

describe("satuDari", () => {
  it("menerima nilai yang ada di daftar", () => {
    expect(satuDari("ambil", ["ambil", "kirim"] as const, "X")).toEqual({
      ok: true,
      data: "ambil",
    });
  });

  it("menolak nilai di luar daftar", () => {
    expect(satuDari("terbang", ["ambil", "kirim"] as const, "X").ok).toBe(false);
  });
});

describe("objek", () => {
  it("menerima objek polos", () => {
    expect(objek({ a: 1 })).toEqual({ ok: true, data: { a: 1 } });
  });

  it("menolak null dan array", () => {
    expect(objek(null).ok).toBe(false);
    expect(objek([1, 2]).ok).toBe(false);
  });
});

describe("tanggalIso", () => {
  it("menerima YYYY-MM-DD", () => {
    expect(tanggalIso("2026-11-20", "Tgl")).toEqual({
      ok: true,
      data: "2026-11-20",
    });
  });

  it("menolak format salah dan tanggal mustahil", () => {
    expect(tanggalIso("20-11-2026", "Tgl").ok).toBe(false);
    expect(tanggalIso("2026-13-45", "Tgl").ok).toBe(false);
  });
});

describe("url", () => {
  it("menerima https", () => {
    expect(url("https://cdn.sanity.io/a.png", "Bukti").ok).toBe(true);
  });

  it("menolak teks bebas dan javascript:", () => {
    expect(url("bukan-url", "Bukti").ok).toBe(false);
    expect(url("javascript:alert(1)", "Bukti").ok).toBe(false);
  });
});