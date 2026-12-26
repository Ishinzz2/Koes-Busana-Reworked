import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { AKUN_CONTOH, idUserDari } from "@/data/contoh";
import { JENIS_BUSANA, jenisDariSlug, pilihanJenis } from "@/lib/jenis";
import { ambilHalamanKatalog, ambilProduk, ambilProdukSerupa } from "@/lib/katalog";
import { bacaLampiran, simpanLampiran } from "@/lib/lampiran";
import { ambilPesananByNomor } from "@/lib/pesanan-baca";
import { buatPesananDesain, tetapkanHarga, type MasukanDesain } from "@/lib/pesanan-tulis";
import type { Saringan } from "@/lib/saringan";
import { kelompokDari, titikWajib } from "@/lib/ukuran";
import { sanityServerClient } from "@/sanity/lib/server";

const folder: string[] = [];
beforeEach(() => {
  folder.push(mkdtempSync(path.join(tmpdir(), "koes-")));
  process.env.KOES_FOLDER_DATA = folder.at(-1);
});
afterAll(() => folder.forEach((f) => rmSync(f, { recursive: true, force: true })));

const budi = idUserDari(AKUN_CONTOH.pelanggan.email);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0]);

const masukan = (ubahan: Partial<MasukanDesain> = {}): MasukanDesain => ({
  namaPemesan: "Budi",
  noWhatsapp: "081200000002",
  pengambilan: "ambil",
  alamatKirim: null,
  alamatPenagihan: null,
  rencanaBayar: null,
  catatan: null,
  caraUkur: "ditempat",
  ukuranBadan: [],
  jadwalUkur: { tanggal: "2027-01-04", jam: "09.00" },
  desain: { jenis: "Kebaya", untuk: "wanita", deskripsi: "Kebaya kutu baru warna sage" },
  kelompok: "kebaya",
  jumlah: 2,
  ...ubahan,
});
const tanpaFoto = async () => [];

describe("pesanan desain custom", () => {
  it("menunggu harga, lalu terbit tagihan setelah admin menetapkannya", async () => {
    const form = new FormData();
    form.append("gambar", new File([PNG], "a.png"));
    form.append("catatanGambar", "Kerahnya");
    const { orderId, nomorPesanan } = await buatPesananDesain(budi, masukan(), async () =>
      simpanLampiran(await bacaLampiran(form), "referensi")
    );

    const p = (await ambilPesananByNomor(nomorPesanan))!;
    expect(p).toMatchObject({ statusPembayaran: "menunggu_harga", totalHarga: 0 });
    expect(p.invoice).toBeFalsy();
    expect(p.batasTanganiAt).toBeTruthy();
    expect(p.items[0]).toMatchObject({ namaProdukSnapshot: "Kebaya Wanita (desain custom)", jumlah: 2 });
    // Kunci berkas tidak ikut terbaca di halaman.
    expect(p.desain?.referensi).toEqual([{ _key: expect.any(String), catatan: "Kerahnya" }]);

    await tetapkanHarga(orderId, { totalHarga: 900_000, deadline: "2027-01-20", kesepakatan: "Brokat" });
    // Selama belum dibayar, harga masih bisa disepakati ulang.
    await tetapkanHarga(orderId, { totalHarga: 800_000, deadline: "2027-01-20", kesepakatan: null });
    const beres = (await ambilPesananByNomor(nomorPesanan))!;
    expect(beres.invoice).toMatchObject({ totalTagihan: 800_000, jumlahDP: 400_000 });
  });

  it("mewajibkan ukuran sesuai jenis dan menolak ukuran standar", async () => {
    await expect(buatPesananDesain(budi, masukan({ caraUkur: "standar" }), tanpaFoto)).rejects.toThrow("custom");
    await expect(buatPesananDesain(budi, masukan({ caraUkur: "badan" }), tanpaFoto)).rejects.toThrow("Lingkar leher");
    const ukuranBadan = titikWajib(["kebaya"]).map((namaUkuran) => ({ namaUkuran, nilai: 40, satuan: "cm" }));
    await buatPesananDesain(budi, masukan({ caraUkur: "badan", jadwalUkur: null, ukuranBadan }), tanpaFoto);
    expect(await sanityServerClient.fetch(`count(*[_type == "orderMeasurement"])`)).toBe(ukuranBadan.length);
  });

  it("mencatat seragam sebagai satu item per ukuran, lengkap dengan angka badannya", async () => {
    const seragam = masukan({
      caraUkur: "standar",
      jadwalUkur: null,
      kelompok: "atasan",
      desain: { jenis: "Seragam", untuk: "pria", deskripsi: "Kemeja kantor biru tua" },
      jumlah: 30,
      rincian: [
        { ukuran: "M", jumlah: 20 },
        { ukuran: "XL", jumlah: 10 },
      ],
    });
    const { orderId, nomorPesanan } = await buatPesananDesain(budi, seragam, tanpaFoto);
    const p = (await ambilPesananByNomor(nomorPesanan))!;
    expect(p.items.map((i) => [i.ukuran, i.jumlah])).toEqual([
      ["M", 20],
      ["XL", 10],
    ]);
    const dada = p.items.map((i) => i.measurements.find((u) => u.namaUkuran === "Lingkar dada")!.nilai);
    expect(dada[1]).toBeGreaterThan(dada[0]);
    await tetapkanHarga(orderId, { totalHarga: 3_000_000, deadline: "2027-02-20", kesepakatan: null });
    expect((await ambilPesananByNomor(nomorPesanan))!.invoice).toMatchObject({ totalTagihan: 3_000_000 });
  });

  it("menolak berkas yang bukan gambar", async () => {
    const form = new FormData();
    form.append("gambar", new File(["bukan gambar sama sekali"], "a.png", { type: "image/png" }));
    await expect(bacaLampiran(form)).rejects.toThrow("bukan PNG");
  });
});

describe("filter jenis baju", () => {
  const cari = (kategori: string | null, jenis: string | null, lain: Partial<Saringan> & { cari?: string } = {}) =>
    ambilHalamanKatalog({ halaman: 1, kategori, jenis, ukuran: [], warna: [], cari: null, urut: "nama", ...lain });

  it("menyaring produk menurut kategori dan jenis", async () => {
    expect((await cari("pria", "kemeja")).produk.map((p) => p.name)).toEqual([
      "Kemeja Linen Natural",
      "Kemeja Polos Katun",
    ]);
    expect((await cari(null, "celana")).total).toBe(3);
    expect((await cari("wanita", "kebaya")).total).toBe(0);
    expect((await cari("wanita", null)).total).toBe(2);
  });

  it("menghitung jenis yang ada dan menawarkan sisanya sebagai custom", async () => {
    const { ada, kosong } = pilihanJenis((await cari("wanita", null)).jenisProduk, "wanita");
    expect(ada).toEqual([
      { slug: "dress", nama: "Dress", jumlah: 1 },
      { slug: "celana", nama: "Celana", jumlah: 1 },
    ]);
    expect(kosong.map((j) => j.slug)).toContain("kebaya");
    expect(kosong.map((j) => j.slug)).not.toContain("beskap");
    expect(pilihanJenis(["Seragam"], "seragam").kosong).toEqual([]);
  });

  it("mengenali penulisan lain dan tidak punya jenis kembar", () => {
    expect(pilihanJenis(["Blouse", " kaus "], "wanita").ada.map((j) => j.slug)).toEqual(["kaos", "blus"]);
    const tulisan = JENIS_BUSANA.flatMap((j) => [j.nama.toLowerCase(), ...(j.lain ?? [])]);
    expect(new Set(tulisan).size).toBe(tulisan.length);
    expect(jenisDariSlug("tidak-ada")).toBeNull();
    expect(kelompokDari({ jenis: "Polo" })).toBe("atasan");
  });

  it("menggabungkan ukuran, harga, warna, dan pencarian", async () => {
    const nama = async (lain: Parameters<typeof cari>[2]) =>
      (await cari("pria", null, lain)).produk.map((p) => p.name);
    expect(await nama({ ukuran: ["XXL"] })).toEqual(["Kemeja Polos Katun", "Setelan Formal"]);
    // Batas bawah ikut terhitung: kemeja Rp 150.000 masuk rentang kedua.
    expect(await nama({ harga: "150rb-200rb" })).toEqual([
      "Celana Chino Slim",
      "Kemeja Linen Natural",
      "Kemeja Polos Katun",
    ]);
    expect(await nama({ warna: ["Biru", "Cokelat"] })).toEqual(["Celana Chino Slim", "Kemeja Polos Katun"]);
    expect(await nama({ ukuran: ["XXL"], warna: ["Biru"], cari: "kemeja" })).toEqual(["Kemeja Polos Katun"]);
    expect(await nama({ ukuran: ["XXL"], warna: ["Cokelat"] })).toEqual([]);
  });

  it("angka di pilihan sama dengan hasil bila pilihan itu ditekan", async () => {
    const { pilihan } = await cari("pria", null, { warna: ["Krem"] });
    expect(pilihan.ukuran.map((u) => u.nilai)).toEqual(["S", "M", "L", "XL", "XXL"]);
    for (const u of pilihan.ukuran) {
      expect((await cari("pria", null, { warna: ["Krem"], ukuran: [u.nilai] })).total).toBe(u.jumlah);
    }
    for (const h of pilihan.harga) {
      expect((await cari("pria", null, { warna: ["Krem"], harga: h.nilai })).total).toBe(h.jumlah);
    }
  });

  it("menampilkan model serupa tanpa produk itu sendiri", async () => {
    const serupa = await ambilProdukSerupa((await ambilProduk("kemeja-polos-katun"))!);
    expect(serupa).toHaveLength(4);
    expect(serupa[0].name).toBe("Kemeja Linen Natural");
    expect(serupa.map((p) => p.slug)).not.toContain("kemeja-polos-katun");
  });
});
