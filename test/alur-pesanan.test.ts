import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { AKUN_CONTOH, idUserDari } from "@/data/contoh";
import type { UserSesi } from "@/lib/auth";
import { ambilInvoice } from "@/lib/invoice";
import {
  ambilPembayaran,
  catatTunai,
  kirimBuktiTransfer,
  mulaiBayarOnline,
  putuskanPembayaran,
} from "@/lib/payments";
import { ambilPesananByNomor } from "@/lib/pesanan-baca";
import { aturTarget, buatPesanan, catatUkuran, tetapkanHarga, ubahStatus } from "@/lib/pesanan-tulis";
import { titikWajib } from "@/lib/ukuran";
import { sanityServerClient } from "@/sanity/lib/server";

// Menguji aturan bisnis dari ujung ke ujung di atas penyimpanan mode lokal.

const akun = (peran: "admin" | "pelanggan"): UserSesi => ({
  _id: idUserDari(AKUN_CONTOH[peran].email),
  name: peran,
  email: AKUN_CONTOH[peran].email,
  role: peran === "admin" ? "admin" : "customer",
});
const admin = akun("admin");
const budi = akun("pelanggan");
const folder: string[] = [];

beforeEach(() => {
  folder.push(mkdtempSync(path.join(tmpdir(), "koes-")));
  process.env.KOES_FOLDER_DATA = folder.at(-1);
});
afterAll(() => folder.forEach((f) => rmSync(f, { recursive: true, force: true })));

async function pesan(jumlah = 1, lain: Partial<Parameters<typeof buatPesanan>[1]> = {}) {
  return buatPesanan(budi._id, {
    namaPemesan: "Budi",
    noWhatsapp: "081200000002",
    pengambilan: "kirim",
    alamatKirim: {
      jalan: "Jl. Contoh 1",
      kecamatan: "Pasarkemis",
      kota: "Tangerang",
      provinsi: "Banten",
      kodePos: "15560",
    },
    alamatPenagihan: null,
    rencanaBayar: null,
    catatan: null,
    caraUkur: "standar",
    ukuranBadan: [],
    jadwalUkur: null,
    items: [
      { productId: "produk-kemeja-linen-natural", ukuran: "M", jumlah },
      { productId: "produk-celana-chino-slim", ukuran: "L", jumlah: 1 },
    ],
    ...lain,
  });
}

const harga = { totalHarga: 370_000, deadline: "2099-01-01", kesepakatan: null };
const ubah = (status: Parameters<typeof ubahStatus>[1]["status"], lain = {}) => ({
  status,
  catatan: null,
  adminId: admin._id,
  ...lain,
});
const stokLinen = async () =>
  (await sanityServerClient.getDocument("privat.material.linen"))?.stokSaatIni;

describe("cara menentukan ukuran", () => {
  it("menyalin angka ukuran standar per item", async () => {
    const { nomorPesanan } = await pesan();
    const p = await ambilPesananByNomor(nomorPesanan);
    const celana = p!.items.find((i) => i.slugSnapshot === "celana-chino-slim")!;
    expect(celana.ukuran).toBe("L");
    expect(celana.measurements).toContainEqual(
      expect.objectContaining({ namaUkuran: "Lingkar pinggang", nilai: 86, satuan: "cm" })
    );
  });

  it("mengabaikan label S/M/L saat memakai ukuran badan", async () => {
    const ukuranBadan = titikWajib(["atasan", "celana"]).map((namaUkuran) => ({ namaUkuran, nilai: 50, satuan: "cm" }));
    const { nomorPesanan } = await pesan(1, { caraUkur: "badan", ukuranBadan });
    const p = await ambilPesananByNomor(nomorPesanan);
    expect(p!.items.map((i) => i.ukuran ?? null)).toEqual([null, null]);
    expect(p!.items.every((i) => i.measurements.length === ukuranBadan.length)).toBe(true);
    expect(p!.items.map((i) => i.kelompokUkuranSnapshot).sort()).toEqual(["atasan", "celana"]);
  });

  it("menolak ukuran badan yang belum lengkap untuk jenis pakaiannya", async () => {
    const atasan = titikWajib(["atasan"]).map((namaUkuran) => ({ namaUkuran, nilai: 50, satuan: "cm" }));
    // Pesanannya juga berisi celana.
    await expect(pesan(1, { caraUkur: "badan", ukuranBadan: atasan })).rejects.toThrow("Panjang celana");
  });

  it("menahan produksi sampai hasil ukur di tempat dicatat", async () => {
    const { orderId, nomorPesanan } = await pesan(1, {
      caraUkur: "ditempat",
      jadwalUkur: { tanggal: "2099-01-05", jam: "10.00" },
    });
    await catatTunai(admin, orderId, "penuh");
    await expect(ubahStatus(orderId, ubah("dipotong"))).rejects.toThrow("hasil ukur");
    await catatUkuran(orderId, [{ namaUkuran: "Lingkar dada", nilai: 100, satuan: "cm" }]);
    await catatUkuran(orderId, [{ namaUkuran: "Lingkar dada", nilai: 101, satuan: "cm" }]);
    await ubahStatus(orderId, ubah("dipotong"));
    const p = await ambilPesananByNomor(nomorPesanan);
    expect(p!.items[0].measurements).toMatchObject([{ nilai: 101 }]);
    expect(p!.jadwalUkur).toEqual({ tanggal: "2099-01-05", jam: "10.00" });
  });
});

describe("model berharga konsultasi", () => {
  it("menunggu harga admin, lalu terkunci setelah dibayar", async () => {
    await sanityServerClient.patch("produk-kemeja-linen-natural").unset(["price"]).commit();
    const { orderId, nomorPesanan, siapBayar } = await pesan();
    expect(siapBayar).toBe(false);
    await expect(catatTunai(admin, orderId, "dp")).rejects.toThrow("Harga belum");
    await expect(ubahStatus(orderId, ubah("dipotong"))).rejects.toThrow("DP");

    expect(await tetapkanHarga(orderId, harga)).toMatchObject({ totalTagihan: 370_000, jumlahDP: 185_000 });
    // Sebelum dibayar masih bisa dikoreksi.
    await tetapkanHarga(orderId, { ...harga, totalHarga: 380_000 });
    const { url } = await mulaiBayarOnline(budi, { orderId, jenis: "dp", metode: "qris" });
    await expect(tetapkanHarga(orderId, harga)).rejects.toThrow("menunggu");
    await putuskanPembayaran((await ambilPembayaran(url.split("/").at(-1)!))!, { status: "valid" });
    await expect(tetapkanHarga(orderId, harga)).rejects.toThrow("sudah membayar");

    await aturTarget(orderId, { deadline: "2099-02-02", kesepakatan: "Kancing kayu" });
    expect(await ambilPesananByNomor(nomorPesanan)).toMatchObject({
      deadline: "2099-02-02",
      invoice: { totalTagihan: 380_000, jumlahDibayar: 190_000 },
    });
  });
});

describe("alur pesanan", () => {
  it("berjalan dari pesanan masuk sampai serah terima", async () => {
    const { orderId, nomorPesanan } = await pesan();
    expect(nomorPesanan).toMatch(/^KB-\d{6}-0001$/);

    // Tagihan langsung terbit dari harga katalog, dan harganya terkunci.
    const baru = await ambilPesananByNomor(nomorPesanan);
    expect(baru).toMatchObject({
      statusPembayaran: "belum_bayar",
      ongkir: 0,
      invoice: { totalTagihan: 350_000, jumlahDP: 175_000 },
    });
    await expect(tetapkanHarga(orderId, harga)).rejects.toThrow("harga katalog");
    await expect(ubahStatus(orderId, ubah("dipotong"))).rejects.toThrow("DP");

    // Bukti transfer menunggu admin, produksi tetap tertahan.
    const { paymentId } = await kirimBuktiTransfer(budi, {
      orderId,
      jenis: "dp",
      buktiKunci: "bukti/x.png",
      catatan: null,
    });
    await expect(ubahStatus(orderId, ubah("dipotong"))).rejects.toThrow("DP");
    await putuskanPembayaran((await ambilPembayaran(paymentId))!, {
      status: "valid",
      adminId: admin._id,
    });

    // Stok baru dipotong saat kain dipotong, dan hanya sekali.
    expect(await stokLinen()).toBe(8);
    await ubahStatus(orderId, ubah("dipotong"));
    expect(await stokLinen()).toBe(6.4);
    await ubahStatus(orderId, ubah("siap"));
    expect(await stokLinen()).toBe(6.4);

    const ambil = { metode: "ambil" as const, kurir: null, nomorResi: null };
    await expect(ubahStatus(orderId, ubah("selesai", { serahTerima: ambil }))).rejects.toThrow(
      "lunas"
    );
    await catatTunai(admin, orderId, "pelunasan");
    await ubahStatus(orderId, ubah("selesai", { serahTerima: ambil }));

    const akhir = await ambilPesananByNomor(nomorPesanan);
    expect(akhir).toMatchObject({
      status: "selesai",
      statusPembayaran: "lunas",
      userId: budi._id,
      invoice: { jumlahDibayar: 350_000, sisaTagihan: 0 },
      handover: { metode: "ambil" },
    });
    expect(akhir?.items).toHaveLength(2);
    expect(akhir?.statusHistory.map((s) => s.status)).toEqual(["baru", "dipotong", "siap", "selesai"]);
  });

  it("menolak pembayaran kedua selama masih ada yang menunggu", async () => {
    const { orderId } = await pesan();
    const hasil = await Promise.allSettled([
      mulaiBayarOnline(budi, { orderId, jenis: "dp", metode: "qris" }),
      mulaiBayarOnline(budi, { orderId, jenis: "dp", metode: "gopay" }),
    ]);
    expect(hasil.filter((h) => h.status === "fulfilled")).toHaveLength(1);
  });

  it("menghitung notifikasi pembayaran berulang hanya sekali", async () => {
    const { orderId } = await pesan();
    const { url } = await mulaiBayarOnline(budi, { orderId, jenis: "dp", metode: "qris" });
    const id = url.split("/").pop()!;
    await putuskanPembayaran((await ambilPembayaran(id))!, { status: "valid" });
    await putuskanPembayaran((await ambilPembayaran(id))!, { status: "valid" });
    expect(await ambilInvoice(orderId)).toMatchObject({
      jumlahDibayar: 175_000,
      statusBayar: "dp_terbayar",
    });
  });

  it("mengembalikan saldo saat verifikasi ditarik", async () => {
    const { orderId } = await pesan();
    const { paymentId } = await catatTunai(admin, orderId, "dp");
    await putuskanPembayaran((await ambilPembayaran(paymentId))!, {
      status: "ditolak",
      alasan: "Salah pesanan",
    });
    expect(await ambilInvoice(orderId)).toMatchObject({
      jumlahDibayar: 0,
      statusBayar: "belum_bayar",
    });
  });

  it("menahan produksi saat stok kurang, kecuali admin memaksa", async () => {
    const { orderId } = await pesan(10);
    await catatTunai(admin, orderId, "dp");
    await expect(ubahStatus(orderId, ubah("dipotong"))).rejects.toThrow("Stok kurang");
    expect(await stokLinen()).toBe(8);
    await ubahStatus(orderId, ubah("dipotong", { paksaStok: true }));
    expect(await stokLinen()).toBe(0);
  });

  it("menolak pelanggan lain membayar pesanan ini", async () => {
    const { orderId } = await pesan();
    const orangLain = { ...budi, _id: "privat.user.lain" };
    await expect(
      mulaiBayarOnline(orangLain, { orderId, jenis: "dp", metode: "qris" })
    ).rejects.toThrow("tidak ditemukan");
  });

  it("memberi nomor berbeda untuk pesanan bersamaan", async () => {
    const hasil = await Promise.all([pesan(), pesan(), pesan()]);
    expect(new Set(hasil.map((h) => h.nomorPesanan)).size).toBe(3);
  });

  it("menolak ukuran yang tidak dijual", async () => {
    await expect(
      buatPesanan(budi._id, {
        namaPemesan: "Budi",
        noWhatsapp: "081200000002",
        pengambilan: "ambil",
        alamatKirim: null,
        alamatPenagihan: null,
        rencanaBayar: null,
        catatan: null,
        caraUkur: "standar",
        ukuranBadan: [],
        jadwalUkur: null,
        items: [{ productId: "produk-celana-kulot", ukuran: "XXL", jumlah: 1 }],
      })
    ).rejects.toThrow("ukuran");
  });
});
