import { describe, expect, it } from "vitest";
import { adaGambar } from "@/components/pesanan/gambar-ukur";
import { NAMA_UKURAN, galatJadwalUkur, tabelUkuranProduk } from "@/lib/ukuran";

describe("tabelUkuranProduk", () => {
  it("memakai titik ukur sesuai jenis busana", () => {
    const [m] = tabelUkuranProduk({ sizes: ["M"], jenis: "Celana", kategoriSlug: "pria" });
    expect(m.angka).toEqual([
      { namaUkuran: "Lingkar pinggang", nilai: 80 },
      { namaUkuran: "Lingkar pinggul", nilai: 96 },
      { namaUkuran: "Panjang celana", nilai: 98 },
    ]);
  });

  it("tidak menampilkan panjang celana untuk rok", () => {
    const [m] = tabelUkuranProduk({ sizes: ["M"], jenis: "Rok", kategoriSlug: "wanita" });
    expect(m.angka.map((a) => a.namaUkuran)).toEqual(["Lingkar pinggang", "Lingkar pinggul"]);
  });

  it("mendahulukan angka admin dan mengosongkan label yang tidak dikenal", () => {
    const tabel = tabelUkuranProduk({
      sizes: ["M", "Jumbo"],
      jenis: "Kemeja",
      kategoriSlug: "pria",
      tabelUkuran: [{ ukuran: "M", angka: [{ namaUkuran: "Lingkar dada", nilai: 99 }] }],
    });
    expect(tabel[0].angka).toEqual([{ namaUkuran: "Lingkar dada", nilai: 99 }]);
    expect(tabel[1].angka).toEqual([]);
  });
});

describe("galatJadwalUkur", () => {
  const hariIni = "2026-12-22"; // Selasa
  it("menerima hari kerja mulai besok", () => {
    expect(galatJadwalUkur({ tanggal: "2026-12-23", jam: "10.00" }, hariIni)).toBeNull();
  });
  it.each([
    ["hari ini", "2026-12-22", "10.00"],
    ["hari Minggu", "2026-12-27", "10.00"],
    ["terlalu jauh", "2027-03-01", "10.00"],
    ["jam di luar layanan", "2026-12-23", "20.00"],
    ["kosong", "", ""],
  ])("menolak %s", (_, tanggal, jam) => {
    expect(galatJadwalUkur({ tanggal, jam }, hariIni)).toBeTypeOf("string");
  });
});

describe("gambar cara mengukur", () => {
  it("tersedia untuk semua titik ukur", () => {
    expect(NAMA_UKURAN.filter((n) => !adaGambar(n))).toEqual([]);
  });
});
