import { describe, expect, it } from "vitest";
import {
  DP_PERSEN,
  jumlahDPDari,
  nominalUntuk,
  nomorInvoiceDari,
  pilihanBayar,
  statusBayarDari,
} from "@/lib/tagihan";

describe("nomorInvoiceDari", () => {
  it("mengganti prefiks KB- menjadi INV-", () => {
    expect(nomorInvoiceDari("KB-261129-0001")).toBe("INV-261129-0001");
  });

  it("tetap menghasilkan nomor walau tanpa prefiks KB-", () => {
    expect(nomorInvoiceDari("261129-0007")).toBe("INV-261129-0007");
  });
});

describe("jumlahDPDari", () => {
  it("memakai DP 50% dari total", () => {
    expect(DP_PERSEN).toBe(50);
    expect(jumlahDPDari(200000)).toBe(100000);
  });

  it("membulatkan ke rupiah terdekat", () => {
    expect(jumlahDPDari(185001)).toBe(92501);
    expect(jumlahDPDari(1)).toBe(1);
  });

  it("menghormati persentase kustom", () => {
    expect(jumlahDPDari(200000, 30)).toBe(60000);
    expect(jumlahDPDari(200000, 0)).toBe(0);
  });
});

describe("statusBayarDari", () => {
  const total = 200000;
  const dp = 100000;

  it("belum bayar saat tidak ada pembayaran", () => {
    expect(statusBayarDari(total, 0, dp)).toBe("belum_bayar");
    expect(statusBayarDari(total, -5, dp)).toBe("belum_bayar");
  });

  it("kurang_dp saat pembayaran di bawah DP", () => {
    expect(statusBayarDari(total, 1, dp)).toBe("kurang_dp");
    expect(statusBayarDari(total, 99999, dp)).toBe("kurang_dp");
  });

  it("dp_terbayar saat pas atau melewati DP tapi belum lunas", () => {
    expect(statusBayarDari(total, dp, dp)).toBe("dp_terbayar");
    expect(statusBayarDari(total, 150000, dp)).toBe("dp_terbayar");
  });

  it("lunas saat pembayaran menutup total", () => {
    expect(statusBayarDari(total, total, dp)).toBe("lunas");
  });

  it("lebih saat pembayaran melebihi total", () => {
    expect(statusBayarDari(total, total + 1, dp)).toBe("lebih");
  });
});

describe("nominalUntuk", () => {
  const tagihan = (jumlahDibayar: number) => ({
    totalTagihan: 185_000,
    jumlahDP: 92_500,
    jumlahDibayar,
  });

  it("menawarkan DP atau bayar penuh sebelum ada pembayaran", () => {
    expect(pilihanBayar(tagihan(0))).toEqual([
      { jenis: "dp", jumlah: 92_500 },
      { jenis: "penuh", jumlah: 185_000 },
    ]);
  });

  it("hanya menawarkan pelunasan setelah DP terbayar", () => {
    expect(pilihanBayar(tagihan(92_500))).toEqual([{ jenis: "pelunasan", jumlah: 92_500 }]);
  });

  it("menagih kekurangan DP saat harga naik setelah DP dibayar", () => {
    expect(nominalUntuk("dp", { ...tagihan(50_000) })).toBe(42_500);
    expect(nominalUntuk("pelunasan", { ...tagihan(50_000) })).toBeNull();
  });

  it("tidak menawarkan apa pun setelah lunas", () => {
    expect(pilihanBayar(tagihan(185_000))).toEqual([]);
  });
});
