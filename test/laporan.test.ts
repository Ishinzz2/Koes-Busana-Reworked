import { describe, expect, it } from "vitest";
import { bacaPeriode, hitungLaporan, rentangIso } from "@/lib/laporan-hitung";

const pesanan = (totalHarga: number, ongkir: number, bahan: { jumlah: number; hargaPerSatuan: number }[]) => ({
  _id: `o${totalHarga}`,
  nomorPesanan: "KB-1",
  namaPemesan: "Uji",
  tanggalSerah: "2026-12-10T03:00:00.000Z",
  totalHarga,
  ongkir,
  items: [{ nama: "Kemeja", jumlah: 2 }],
  bahan,
});

describe("hitungLaporan", () => {
  const hasil = hitungLaporan({
    selesai: [pesanan(400_000, 20_000, [{ jumlah: 3.2, hargaPerSatuan: 65_000 }]), pesanan(200_000, 0, [])],
    kasMasuk: [
      { metode: "qris", jumlah: 300_000 },
      { metode: "transfer", jumlah: 200_000 },
      { metode: "qris", jumlah: 120_000 },
    ],
    pengeluaran: [
      { _id: "e1", tanggal: "2026-12-05", kategori: "Listrik", jumlah: 150_000 },
      { _id: "e2", tanggal: "2026-12-06", kategori: "Upah", jumlah: 100_000 },
    ],
    dikembalikan: 120_000,
    pesananBaru: 4,
    dibatalkan: 1,
    piutang: 90_000,
  });

  it("menghitung laba kotor dari penjualan dikurangi biaya bahan, tanpa ongkir", () => {
    expect(hasil.penjualan).toBe(600_000);
    expect(hasil.ongkir).toBe(20_000);
    expect(hasil.hpp).toBe(208_000);
    expect(hasil.labaKotor).toBe(392_000);
    expect(hasil.marginKotor).toBe(65.3);
  });

  it("menghitung laba bersih setelah beban operasional", () => {
    expect(hasil.bebanOperasional).toBe(250_000);
    expect(hasil.labaBersih).toBe(142_000);
    expect(hasil.marginBersih).toBe(23.7);
  });

  it("merangkum kas masuk per metode dan menandai HPP yang belum lengkap", () => {
    expect(hasil.kasMasuk).toBe(620_000);
    expect(hasil.kasBersih).toBe(500_000);
    expect(hasil.kasPerMetode[0]).toEqual({ metode: "qris", jumlah: 420_000 });
    expect(hasil.hppBelumLengkap).toBe(1);
    expect(hasil.rataRataPesanan).toBe(300_000);
    expect(hasil.potongTerjual).toBe(4);
  });

  it("aman untuk periode tanpa transaksi", () => {
    const kosong = hitungLaporan({ selesai: [], kasMasuk: [], dikembalikan: 0, pengeluaran: [], pesananBaru: 0, dibatalkan: 0, piutang: 0 });
    expect(kosong.marginKotor).toBe(0);
    expect(kosong.rataRataPesanan).toBe(0);
  });
});

describe("periode laporan", () => {
  it("memakai bulan berjalan bila kosong dan menukar urutan yang terbalik", () => {
    expect(bacaPeriode(undefined, undefined, "2026-12-21")).toEqual({ dari: "2026-12-01", sampai: "2026-12-21" });
    expect(bacaPeriode("2026-12-20", "2026-12-01", "2026-12-21")).toEqual({ dari: "2026-12-01", sampai: "2026-12-20" });
    expect(bacaPeriode("bukan-tanggal", "2026-12-05", "2026-12-21").dari).toBe("2026-12-01");
  });

  it("menghitung rentang sehari penuh dalam WIB", () => {
    expect(rentangIso({ dari: "2026-12-01", sampai: "2026-12-01" })).toEqual({
      mulai: "2026-11-30T17:00:00.000Z",
      akhir: "2026-12-01T16:59:59.999Z",
    });
  });
});
