import { describe, expect, it } from "vitest";
import { formatRupiah, formatTanggal } from "@/lib/format";

describe("formatRupiah", () => {
  it("memformat 50000 dengan pemisah ribuan", () => {
    expect(formatRupiah(50000)).toContain("50.000");
  });

  it("memformat nol", () => {
    expect(formatRupiah(0)).toContain("0");
  });
});

describe("formatTanggal", () => {
  it("mengembalikan string kosong untuk input kosong", () => {
    expect(formatTanggal("")).toBe("");
  });

  it("mengembalikan string kosong untuk null/undefined", () => {
    expect(formatTanggal(null)).toBe("");
    expect(formatTanggal(undefined)).toBe("");
  });

  it("memformat tanggal valid", () => {
    expect(formatTanggal("2026-11-20T00:00:00.000Z")).not.toBe("");
  });

  it("mengembalikan string kosong untuk tanggal tidak valid", () => {
    expect(formatTanggal("bukan-tanggal")).toBe("");
  });
});