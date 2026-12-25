import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { AKUN_CONTOH, idUserDari } from "@/data/contoh";
import type { UserSesi } from "@/lib/auth";
import { batalkanTakDitangani, sapuBatasWaktu } from "@/lib/batal-otomatis";
import { batasTanganiDari, lewatBatasTangani } from "@/lib/batas-tangani";
import { formatWaktu } from "@/lib/format";
import { ambilPembayaran, catatTunai, kirimBuktiTransfer, mulaiBayarOnline, putuskanPembayaran } from "@/lib/payments";
import { ambilPesananByNomor, ambilPesananPelanggan, ambilPesananSegar } from "@/lib/pesanan-baca";
import { aturTarget, buatPesanan, ubahStatus } from "@/lib/pesanan-tulis";
import { sanityServerClient } from "@/sanity/lib/server";

const akun = (peran: "admin" | "pelanggan"): UserSesi => ({
  _id: idUserDari(AKUN_CONTOH[peran].email),
  name: peran,
  email: AKUN_CONTOH[peran].email,
  role: peran === "admin" ? "admin" : "customer",
});
const admin = akun("admin");
const budi = akun("pelanggan");
const target = { deadline: "2099-01-01", kesepakatan: "" };
const folder: string[] = [];

beforeEach(() => {
  folder.push(mkdtempSync(path.join(tmpdir(), "koes-")));
  process.env.KOES_FOLDER_DATA = folder.at(-1);
});
afterAll(() => folder.forEach((f) => rmSync(f, { recursive: true, force: true })));

const pesan = (olehAdmin = false) =>
  buatPesanan(
    budi._id,
    {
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
      items: [{ productId: "produk-kemeja-linen-natural", ukuran: "M", jumlah: 1 }],
    },
    olehAdmin
  );

/** Anggap pesanan dibuat `jam` jam yang lalu. */
async function mundurkan(orderId: string, jam: number) {
  const dibuat = new Date(Date.now() - jam * 3_600_000).toISOString();
  await sanityServerClient
    .patch(orderId)
    .set({ tanggalPesan: dibuat, batasTanganiAt: batasTanganiDari(dibuat) })
    .commit();
}
const jumlahEmailBatal = () =>
  sanityServerClient.fetch<number>(`count(*[_type == "notification" && subjek match "*dibatalkan*"])`);

describe("batas waktu", () => {
  it("tepat 48 jam dan ditampilkan dalam WIB", () => {
    const batas = batasTanganiDari("2026-12-24T18:30:00.000Z");
    expect(batas).toBe("2026-12-26T18:30:00.000Z");
    // 18.30 UTC sudah berganti hari di Jakarta.
    expect(formatWaktu(batas)).toBe("27 Des 2026 pukul 01.30 WIB");
    expect(formatWaktu("2026-12-26T17:00:00.000Z")).toBe("27 Des 2026 pukul 00.00 WIB");
    const p = { status: "baru", batasTanganiAt: batas };
    expect(lewatBatasTangani(p, Date.parse(batas) - 1)).toBe(false);
    expect(lewatBatasTangani(p, Date.parse(batas))).toBe(true);
  });
});

describe("pembatalan otomatis", () => {
  it("membatalkan setelah 48 jam, sekali saja, dengan alasan dan catatan sistem", async () => {
    const { orderId, nomorPesanan } = await pesan();
    await mundurkan(orderId, 47);
    expect(await batalkanTakDitangani()).toBe(0);
    await mundurkan(orderId, 49);

    const hasil = await Promise.all([batalkanTakDitangani(), batalkanTakDitangani(), batalkanTakDitangani()]);
    expect(hasil.reduce((a, b) => a + b)).toBe(1);
    expect(await batalkanTakDitangani()).toBe(0);

    const p = await ambilPesananByNomor(nomorPesanan);
    expect(p).toMatchObject({ status: "dibatalkan" });
    expect(p!.dibatalkanOtomatisAt).toBeTruthy();
    expect(p!.statusHistory.filter((s) => s.status === "dibatalkan")).toHaveLength(1);
    expect(p!.statusHistory.at(-1)).toMatchObject({
      otomatis: true,
      catatan: expect.stringContaining("belum ditangani toko dalam 2 hari"),
    });
    expect(await jumlahEmailBatal()).toBe(1);
  });

  it("melewati pesanan yang sudah ditangani, pesanan lama, dan pesanan buatan admin", async () => {
    const ditangani = await pesan();
    await aturTarget(ditangani.orderId, target);
    await mundurkan(ditangani.orderId, 100);

    const tunai = await pesan();
    await catatTunai(admin, tunai.orderId, "dp");
    await mundurkan(tunai.orderId, 100);

    const lama = await pesan();
    await sanityServerClient.patch(lama.orderId).unset(["batasTanganiAt"]).commit();

    const buatanAdmin = await pesan(true);
    expect((await ambilPesananByNomor(buatanAdmin.nomorPesanan))!.batasTanganiAt ?? null).toBeNull();
    expect(await batalkanTakDitangani()).toBe(0);
  });

  it("hanya satu pihak menang saat admin menangani di detik yang sama", async () => {
    const { orderId, nomorPesanan } = await pesan();
    await mundurkan(orderId, 49);
    const [tangani, batal] = await Promise.allSettled([aturTarget(orderId, target), batalkanTakDitangani()]);
    const p = (await ambilPesananByNomor(nomorPesanan))!;
    const adminMenang = tangani.status === "fulfilled";
    expect(batal).toMatchObject({ status: "fulfilled", value: adminMenang ? 0 : 1 });
    expect(p.status).toBe(adminMenang ? "baru" : "dibatalkan");
    expect(Boolean(p.ditanganiAt)).toBe(adminMenang);
  });

  it("menunggu QRIS yang sedang dibayar, lalu mencatat uang yang harus dikembalikan", async () => {
    const { orderId, nomorPesanan } = await pesan();
    const { url } = await mulaiBayarOnline(budi, { orderId, jenis: "dp", metode: "qris" });
    await mundurkan(orderId, 49);
    expect((await sapuBatasWaktu()).pesanan).toBe(0);

    // Terverifikasi otomatis: tetap belum ditangani admin.
    await putuskanPembayaran((await ambilPembayaran(url.split("/").at(-1)!))!, { status: "valid" });
    expect((await sapuBatasWaktu()).pesanan).toBe(1);
    const p = await ambilPesananByNomor(nomorPesanan);
    expect(p).toMatchObject({ status: "dibatalkan", invoice: { jumlahDibayar: 92_500 } });
    expect(p!.statusHistory.at(-1)!.catatan).toContain("dikembalikan");
  });

  it("menutup QRIS kedaluwarsa dulu, lalu membatalkan pesanannya", async () => {
    const { orderId } = await pesan();
    const { url } = await mulaiBayarOnline(budi, { orderId, jenis: "dp", metode: "qris" });
    await sanityServerClient
      .patch(url.split("/").at(-1)!)
      .set({ dibayarAt: new Date(Date.now() - 3_600_000).toISOString() })
      .commit();
    await mundurkan(orderId, 49);
    expect(await sapuBatasWaktu()).toEqual({ pembayaran: 1, pesanan: 1, pengingat: 0 });
  });

  it("membatalkan walau ada bukti transfer, dan buktinya tetap bisa diputuskan", async () => {
    const { orderId, nomorPesanan } = await pesan();
    const { paymentId } = await kirimBuktiTransfer(budi, {
      orderId,
      jenis: "dp",
      buktiKunci: "bukti/x.png",
      catatan: null,
    });
    await mundurkan(orderId, 49);
    expect(await batalkanTakDitangani()).toBe(1);
    await putuskanPembayaran((await ambilPembayaran(paymentId))!, { status: "valid", adminId: admin._id });
    const p = await ambilPesananByNomor(nomorPesanan);
    expect(p).toMatchObject({ status: "dibatalkan", invoice: { jumlahDibayar: 92_500 } });
    expect(p!.statusHistory.at(-1)!.catatan).toContain("Bukti transfer");
  });

  it("menolak pembayaran baru setelah lewat batas, dan membatalkan saat halaman dibuka", async () => {
    const satu = await pesan();
    const dua = await pesan();
    await mundurkan(satu.orderId, 49);
    await mundurkan(dua.orderId, 49);
    await expect(
      mulaiBayarOnline(budi, { orderId: satu.orderId, jenis: "dp", metode: "qris" })
    ).rejects.toThrow("batas waktu");
    expect((await ambilPesananSegar(satu.nomorPesanan))!.status).toBe("dibatalkan");
    expect((await ambilPesananPelanggan(budi._id)).map((p) => p.status)).toEqual(["dibatalkan", "dibatalkan"]);
    await expect(
      ubahStatus(satu.orderId, { status: "dipotong", catatan: null, adminId: admin._id })
    ).rejects.toThrow("dibatalkan");
  });
});
