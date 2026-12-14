import { describe, expect, it } from "vitest";
import {
  STATUS_PESANAN,
  bolehRevisi,
  bolehTransisi,
  pesanTransisiTidakSah,
  statusDikenal,
  statusTerminal,
} from "@/lib/order-status";

describe("statusDikenal", () => {
  it("mengenali semua status resmi", () => {
    for (const s of STATUS_PESANAN) {
      expect(statusDikenal(s)).toBe(true);
    }
  });

  it("menolak status asing", () => {
    expect(statusDikenal("lunas")).toBe(false);
    expect(statusDikenal("")).toBe(false);
  });
});

describe("statusTerminal", () => {
  it("selesai dan dibatalkan bersifat final", () => {
    expect(statusTerminal("selesai")).toBe(true);
    expect(statusTerminal("dibatalkan")).toBe(true);
  });

  it("tahap produksi bukan final", () => {
    expect(statusTerminal("baru")).toBe(false);
    expect(statusTerminal("siap")).toBe(false);
  });
});

describe("bolehTransisi", () => {
  it("mengizinkan maju satu tahap", () => {
    expect(bolehTransisi("baru", "dipotong")).toBe(true);
    expect(bolehTransisi("siap", "selesai")).toBe(true);
  });

  it("mengizinkan lompat maju (pencatatan terlambat)", () => {
    expect(bolehTransisi("baru", "dijahit")).toBe(true);
  });

  it("menolak mundur", () => {
    expect(bolehTransisi("dijahit", "dipotong")).toBe(false);
    expect(bolehTransisi("selesai", "baru")).toBe(false);
  });

  it("menolak perubahan dari status final", () => {
    expect(bolehTransisi("selesai", "dibatalkan")).toBe(false);
    expect(bolehTransisi("dibatalkan", "baru")).toBe(false);
  });

  it("mengizinkan pembatalan dari tahap mana pun yang belum final", () => {
    for (const s of ["baru", "dipotong", "dijahit", "finishing", "siap"]) {
      expect(bolehTransisi(s, "dibatalkan")).toBe(true);
    }
  });

  it("menolak transisi ke status yang sama", () => {
    expect(bolehTransisi("baru", "baru")).toBe(false);
  });

  it("menolak status tak dikenal", () => {
    expect(bolehTransisi("baru", "hilang")).toBe(false);
  });
});

describe("pesanTransisiTidakSah", () => {
  it("memberi pesan khusus untuk status final", () => {
    expect(pesanTransisiTidakSah("selesai", "baru")).toContain("selesai");
    expect(pesanTransisiTidakSah("dibatalkan", "baru")).toContain("dibatalkan");
  });

  it("memberi pesan umum untuk transisi tidak sah lainnya", () => {
    const pesan = pesanTransisiTidakSah("dijahit", "dipotong");
    expect(pesan).toContain("dijahit");
    expect(pesan).toContain("dipotong");
  });
});

describe("bolehRevisi", () => {
  it("mengizinkan revisi selama pesanan belum final", () => {
    expect(bolehRevisi("baru")).toBe(true);
    expect(bolehRevisi("siap")).toBe(true);
  });

  it("menolak revisi pada pesanan final", () => {
    expect(bolehRevisi("selesai")).toBe(false);
    expect(bolehRevisi("dibatalkan")).toBe(false);
  });
});
