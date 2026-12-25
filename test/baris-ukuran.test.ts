import { describe, expect, it } from "vitest";
import {
  barisLengkap,
  barisTampil,
  barisUkuran,
  galatUkuran,
  keUkuran,
  segarkanBaris,
} from "@/components/pesanan/baris-ukuran";
import { KELOMPOK_UKURAN, NAMA_UKURAN, kelompokDari, titikKurang, titikWajib } from "@/lib/ukuran";

const isi = (nama: string[], nilai = "50") => nama.map((n) => ({ namaUkuran: n, nilai: Number(nilai), satuan: "cm" }));

describe("ukuran wajib per jenis pakaian", () => {
  it.each(KELOMPOK_UKURAN)("%s hanya memakai titik ukur yang dikenal", (k) => {
    const wajib = titikWajib([k]);
    expect(wajib.length).toBeGreaterThanOrEqual(4);
    expect(wajib.every((n) => NAMA_UKURAN.includes(n))).toBe(true);
    expect(titikKurang([k], isi(wajib))).toEqual([]);
  });

  it("membedakan rok, celana, dan atasan, lalu menggabungkannya tanpa kembar", () => {
    expect(titikWajib(["rok"])).toEqual(["Lingkar pinggang", "Lingkar pinggul", "Tinggi panggul", "Panjang rok"]);
    expect(titikWajib(["celana"])).toContain("Lingkar pesak");
    expect(titikWajib(["celana"])).not.toContain("Panjang rok");
    expect(titikWajib(["atasan"])).not.toContain("Panjang celana");
    const gabungan = titikWajib(["atasan", "celana"]);
    expect(gabungan).toEqual(titikWajib(["setelan-celana"]));
    expect(new Set(gabungan).size).toBe(gabungan.length);
  });

  it.each([
    [{ kelompokUkuran: "rok", jenis: "Kemeja" }, "rok"],
    [{ jenis: "Celana Chino Slim" }, "celana"],
    [{ jenis: "Rok Plisket" }, "rok"],
    [{ jenis: "Setelan Rok Kantor" }, "setelan-rok"],
    [{ jenis: "Kebaya Kutubaru" }, "kebaya"],
    [{ jenis: "Dress Sarimbit" }, "terusan"],
    [{ jenis: "Jaket Denim" }, "atasan"],
    [{ jenis: "Seragam" }, "setelan-celana"],
    [{ kelompokUkuran: "asal", jenis: null }, "setelan-celana"],
  ])("menentukan kelompok %o", (masukan, hasil) => {
    expect(kelompokDari(masukan)).toBe(hasil);
  });
});

describe("baris isian", () => {
  const wajib = titikWajib(["rok"]);

  it("menyebut ukuran wajib yang kosong", () => {
    const baris = barisTampil(barisLengkap(isi(["Lingkar pinggang"])), wajib);
    expect(baris).toHaveLength(4);
    expect(galatUkuran(baris, wajib)).toContain("3 ukuran wajib");
    expect(galatUkuran(barisTampil(barisLengkap(isi(wajib)), wajib), wajib)).toBeNull();
  });

  it("menyembunyikan titik lain tanpa membuang nilainya", () => {
    const semua = barisLengkap(isi(["Lingkar pinggang", "Panjang celana"]));
    expect(keUkuran(barisTampil(semua, wajib)).map((u) => u.namaUkuran)).toEqual(["Lingkar pinggang"]);
    expect(keUkuran(barisTampil(semua, titikWajib(["celana"])))).toHaveLength(2);
  });

  it("menjaga ukuran khusus dari profil dan draf lama", () => {
    const baris = segarkanBaris([
      { kunci: "a", namaUkuran: "Lingkar betis", nilai: "35,5", satuan: "cm" },
      { kunci: "b", namaUkuran: "Lingkar pinggang", nilai: "80", satuan: "cm" },
    ]);
    expect(keUkuran(barisTampil(baris, wajib))).toEqual([
      { namaUkuran: "Lingkar pinggang", nilai: 80, satuan: "cm" },
      { namaUkuran: "Lingkar betis", nilai: 35.5, satuan: "cm" },
    ]);
  });

  it("menolak nama kembar dan angka di luar batas", () => {
    const lengkap = barisLengkap(isi(wajib));
    const kembar = barisUkuran("lingkar pinggang", { nilai: "80", tambahan: true });
    expect(galatUkuran(barisTampil([...lengkap, kembar], wajib), wajib)).toContain("dua kali");
    expect(galatUkuran([barisUkuran("Panjang rok", { nilai: "abc" })])).toContain("antara 1 dan 500");
  });
});
