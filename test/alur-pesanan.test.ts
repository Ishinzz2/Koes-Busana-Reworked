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
import { buatPesanan, tetapkanHarga, ubahStatus } from "@/lib/pesanan-tulis";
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

async function pesan(jumlah = 1) {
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
    catatan: null,
    ukuranBadan: [{ namaUkuran: "Lingkar dada", nilai: 98, satuan: "cm" }],
    items: [
      { productId: "produk-kemeja-linen-natural", ukuran: "M", jumlah },
      { productId: "produk-celana-chino-slim", ukuran: "L", jumlah: 1 },
    ],
  });
}

const harga = { totalHarga: 350_000, ongkir: 20_000, deadline: "2099-01-01", kesepakatan: null };
const ubah = (status: Parameters<typeof ubahStatus>[1]["status"], lain = {}) => ({
  status,
  catatan: null,
  adminId: admin._id,
  ...lain,
});
const stokLinen = async () =>
  (await sanityServerClient.getDocument("privat.material.linen"))?.stokSaatIni;

describe("alur pesanan", () => {
  it("berjalan dari pesanan masuk sampai serah terima", async () => {
    const { orderId, nomorPesanan } = await pesan();
    expect(nomorPesanan).toMatch(/^KB-\d{6}-0001$/);

    // Belum ada harga final: belum bisa dibayar dan belum bisa diproduksi.
    await expect(catatTunai(admin, orderId, "dp")).rejects.toThrow("Harga final");
    await expect(ubahStatus(orderId, ubah("dipotong"))).rejects.toThrow("DP");

    const tagihan = await tetapkanHarga(orderId, harga);
    expect(tagihan).toMatchObject({ totalTagihan: 370_000, jumlahDP: 185_000 });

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
      invoice: { jumlahDibayar: 370_000, sisaTagihan: 0 },
      handover: { metode: "ambil" },
    });
    expect(akhir?.items).toHaveLength(2);
    expect(akhir?.statusHistory.map((s) => s.status)).toEqual(["baru", "dipotong", "siap", "selesai"]);
  });

  it("menolak pembayaran kedua selama masih ada yang menunggu", async () => {
    const { orderId } = await pesan();
    await tetapkanHarga(orderId, harga);
    const hasil = await Promise.allSettled([
      mulaiBayarOnline(budi, { orderId, jenis: "dp", metode: "qris" }),
      mulaiBayarOnline(budi, { orderId, jenis: "dp", metode: "gopay" }),
    ]);
    expect(hasil.filter((h) => h.status === "fulfilled")).toHaveLength(1);
    await expect(tetapkanHarga(orderId, harga)).rejects.toThrow("menunggu");
  });

  it("menghitung notifikasi pembayaran berulang hanya sekali", async () => {
    const { orderId } = await pesan();
    await tetapkanHarga(orderId, harga);
    const { url } = await mulaiBayarOnline(budi, { orderId, jenis: "dp", metode: "qris" });
    const id = url.split("/").pop()!;
    await putuskanPembayaran((await ambilPembayaran(id))!, { status: "valid" });
    await putuskanPembayaran((await ambilPembayaran(id))!, { status: "valid" });
    expect(await ambilInvoice(orderId)).toMatchObject({
      jumlahDibayar: 185_000,
      statusBayar: "dp_terbayar",
    });
  });

  it("mengembalikan saldo saat verifikasi ditarik", async () => {
    const { orderId } = await pesan();
    await tetapkanHarga(orderId, harga);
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
    await tetapkanHarga(orderId, harga);
    await catatTunai(admin, orderId, "dp");
    await expect(ubahStatus(orderId, ubah("dipotong"))).rejects.toThrow("Stok kurang");
    expect(await stokLinen()).toBe(8);
    await ubahStatus(orderId, ubah("dipotong", { paksaStok: true }));
    expect(await stokLinen()).toBe(0);
  });

  it("menolak pelanggan lain membayar pesanan ini", async () => {
    const { orderId } = await pesan();
    await tetapkanHarga(orderId, harga);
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
        catatan: null,
        ukuranBadan: [],
        items: [{ productId: "produk-celana-kulot", ukuran: "XXL", jumlah: 1 }],
      })
    ).rejects.toThrow("ukuran");
  });
});
