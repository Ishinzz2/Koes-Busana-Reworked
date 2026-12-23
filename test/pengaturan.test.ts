import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { AKUN_CONTOH, idUserDari } from "@/data/contoh";
import type { UserSesi } from "@/lib/auth";
import { batalkanTakDitangani, ingatkanAdmin } from "@/lib/batal-otomatis";
import { jamBatas, teksJam } from "@/lib/batas-tangani";
import { tanggalWib } from "@/lib/format";
import { ambilInvoice } from "@/lib/invoice";
import { notifikasiAdmin } from "@/lib/notify";
import { ambilPembayaran, catatTunai, mulaiBayarOnline, selaraskanMidtrans } from "@/lib/payments";
import { bagianPublik, isianDari, pengaturanDari, type IsianPengaturan } from "@/lib/pengaturan";
import { ambilIsianPengaturan, simpanPengaturan } from "@/lib/pengaturan-server";
import { harusDikembalikan } from "@/lib/pengembalian";
import { ambilPerluDikembalikan, catatPengembalian } from "@/lib/pengembalian-server";
import { ambilPesananByNomor } from "@/lib/pesanan-baca";
import { aturTarget, buatPesanan, ubahStatus } from "@/lib/pesanan-tulis";
import { ANGKA_DASAR } from "@/lib/ukuran";
import { sanityServerClient } from "@/sanity/lib/server";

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

/** Kemeja contoh berharga Rp185.000. */
const pesan = () =>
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
    items: [{ productId: "produk-kemeja-linen-natural", ukuran: "M", jumlah: 1 }],
  });
const ubahPengaturan = async (ubahan: Partial<IsianPengaturan>) =>
  simpanPengaturan({ ...(await ambilIsianPengaturan()), ...ubahan }, admin._id);
const email = (peristiwa: string) =>
  sanityServerClient.fetch<{ tujuan: string; isi: string }[]>(
    `*[_type == "notification" && peristiwa == $peristiwa]{ tujuan, isi }`,
    { peristiwa }
  );

describe("nilai pengaturan", () => {
  it("memakai bawaan selama belum pernah disimpan", () => {
    const p = pengaturanDari(null);
    expect(p).toMatchObject({ dpPersen: 50, batasBayarMenit: 45, batasTanganiJam: 48, emailAdmin: [] });
    expect(p.angkaDasar).toEqual(ANGKA_DASAR);
    expect(p.rekening?.contoh).toBe(true);
  });

  it("tidak mencampur rekening yang terisi sebagian, dan mengabaikan baris ukuran rusak", () => {
    expect(isianDari({ bankNama: "BNI", bankNomor: "" }).bankNama).toBe("");
    const { angkaDasar } = isianDari({ ukuranDasar: [{ kategori: "pria", ukuran: "M", nilai: [1, 2] }] });
    expect(angkaDasar).toEqual(ANGKA_DASAR);
  });

  it("tidak mengirim email admin ke browser", () => {
    const publik = bagianPublik(pengaturanDari({ emailAdmin: ["rahasia@contoh.test"] }));
    expect(JSON.stringify(publik)).not.toContain("rahasia");
  });

  it("menulis batas waktu dengan jelas", () => {
    expect(teksJam(48)).toBe("2 hari (48 jam)");
    expect(teksJam(36)).toBe("36 jam");
  });
});

describe("perubahan pengaturan", () => {
  it("berlaku untuk pesanan baru dan tidak mengubah pesanan lama", async () => {
    const lama = await pesan();
    const angkaDasar = structuredClone(ANGKA_DASAR);
    angkaDasar.pria.M[0] = 123;
    await ubahPengaturan({ dpPersen: 30, batasTanganiJam: 72, batasBayarMenit: 20, angkaDasar });
    const baru = await pesan();

    const pLama = (await ambilPesananByNomor(lama.nomorPesanan))!;
    const pBaru = (await ambilPesananByNomor(baru.nomorPesanan))!;
    expect(pLama.invoice).toMatchObject({ dpPersen: 50, jumlahDP: 92_500 });
    expect(pBaru.invoice).toMatchObject({ dpPersen: 30, jumlahDP: 55_500 });
    expect(jamBatas({ tanggalPesan: pLama.tanggalPesan, batasTanganiAt: pLama.batasTanganiAt! })).toBe(48);
    expect(jamBatas({ tanggalPesan: pBaru.tanggalPesan, batasTanganiAt: pBaru.batasTanganiAt! })).toBe(72);
    expect((await ambilIsianPengaturan()).angkaDasar.pria.M[0]).toBe(123);
  });

  it("menyimpan batas bayar di setiap pembayaran", async () => {
    await ubahPengaturan({ batasBayarMenit: 20 });
    const { orderId } = await pesan();
    const { url } = await mulaiBayarOnline(budi, { orderId, jenis: "dp", metode: "qris" });
    const id = url.split("/").at(-1)!;
    // Pengaturan diperpanjang setelah pembayaran dimulai: batas lama tetap berlaku.
    await ubahPengaturan({ batasBayarMenit: 120 });
    await sanityServerClient
      .patch(id)
      .set({ dibayarAt: new Date(Date.now() - 25 * 60_000).toISOString() })
      .commit();
    expect(await selaraskanMidtrans((await ambilPembayaran(id))!)).toBe("kedaluwarsa");
  });
});

describe("pengembalian dana", () => {
  const isi = (jumlah: number, sisaDilihat: number) => ({
    jumlah,
    sisaDilihat,
    tanggal: tanggalWib(),
    metode: "transfer" as const,
    referensi: "TRX-1",
    buktiKunci: null,
  });
  async function batalSetelahDp() {
    const p = await pesan();
    await catatTunai(admin, p.orderId, "dp");
    await ubahStatus(p.orderId, { status: "dibatalkan", catatan: "Bahan habis", adminId: admin._id });
    return p;
  }

  it("menghitung uang yang harus dikembalikan", () => {
    const uang = { totalTagihan: 100, jumlahDibayar: 130, jumlahDikembalikan: 0 };
    expect(harusDikembalikan("baru", uang)).toBe(30);
    expect(harusDikembalikan("dibatalkan", uang)).toBe(130);
    expect(harusDikembalikan("dibatalkan", { ...uang, jumlahDikembalikan: 130 })).toBe(0);
    expect(harusDikembalikan("baru", { ...uang, jumlahDibayar: 50 })).toBe(0);
    expect(harusDikembalikan("dibatalkan", null)).toBe(0);
  });

  it("mencatat bertahap sampai habis lalu hilang dari daftar", async () => {
    const { orderId, nomorPesanan } = await batalSetelahDp();
    expect(await ambilPerluDikembalikan()).toMatchObject([{ nomorPesanan, sisa: 92_500 }]);
    await catatPengembalian(orderId, isi(50_000, 92_500), admin._id);
    expect(await ambilPerluDikembalikan()).toMatchObject([{ sisa: 42_500 }]);
    await catatPengembalian(orderId, isi(42_500, 42_500), admin._id);
    expect(await ambilPerluDikembalikan()).toEqual([]);
    const p = (await ambilPesananByNomor(nomorPesanan))!;
    expect(p.pengembalian.map((k) => k.jumlah)).toEqual([50_000, 42_500]);
    expect(p.invoice).toMatchObject({ jumlahDibayar: 92_500, jumlahDikembalikan: 92_500 });
    await expect(catatPengembalian(orderId, isi(1, 0), admin._id)).rejects.toThrow("Tidak ada uang");
  });

  it("menolak klik ganda, kiriman ulang, dan jumlah berlebih", async () => {
    const { orderId, nomorPesanan } = await batalSetelahDp();
    await expect(catatPengembalian(orderId, isi(92_501, 92_500), admin._id)).rejects.toThrow("melebihi");
    const hasil = await Promise.allSettled([
      catatPengembalian(orderId, isi(10_000, 92_500), admin._id),
      catatPengembalian(orderId, isi(10_000, 92_500), admin._id),
    ]);
    expect(hasil.filter((h) => h.status === "fulfilled")).toHaveLength(1);
    await expect(catatPengembalian(orderId, isi(10_000, 92_500), admin._id)).rejects.toThrow("Muat ulang");
    expect((await ambilPesananByNomor(nomorPesanan))!.invoice!.jumlahDikembalikan).toBe(10_000);
  });

  it("menolak tanggal yang tidak masuk akal dan pesanan yang tidak kelebihan bayar", async () => {
    const batal = await batalSetelahDp();
    for (const tanggal of ["2099-01-01", "2020-01-01"]) {
      await expect(
        catatPengembalian(batal.orderId, { ...isi(1_000, 92_500), tanggal }, admin._id)
      ).rejects.toThrow("Tanggal");
    }
    const jalan = await pesan();
    await catatTunai(admin, jalan.orderId, "dp");
    await expect(catatPengembalian(jalan.orderId, isi(1_000, 92_500), admin._id)).rejects.toThrow("Tidak ada uang");
  });

  it("mengembalikan kelebihan bayar membuat tagihan kembali lunas", async () => {
    const { orderId, nomorPesanan } = await pesan();
    const { paymentId } = await catatTunai(admin, orderId, "penuh");
    await sanityServerClient.patch(paymentId).set({ jumlah: 200_000 }).commit();
    const invoice = (await ambilInvoice(orderId))!;
    await sanityServerClient.patch(invoice._id).set({ jumlahDibayar: 200_000, statusBayar: "lebih" }).commit();
    await catatPengembalian(orderId, isi(15_000, 15_000), admin._id);
    expect(await ambilPesananByNomor(nomorPesanan)).toMatchObject({
      statusPembayaran: "lunas",
      invoice: { statusBayar: "lunas", sisaTagihan: 0 },
    });
  });
});

describe("notifikasi admin", () => {
  it("dikirim ke alamat di pengaturan, atau ke akun admin bila kosong", async () => {
    const { orderId, nomorPesanan } = await pesan();
    const kabar = { orderId, nomorPesanan, peristiwa: "admin_pesanan_baru" as const, subjek: "Baru", isi: "Isi" };
    await notifikasiAdmin(kabar);
    expect((await email("admin_pesanan_baru")).map((e) => e.tujuan)).toEqual([admin.email]);
    await ubahPengaturan({ emailAdmin: ["satu@contoh.test", "dua@contoh.test"] });
    await notifikasiAdmin(kabar);
    const semua = await email("admin_pesanan_baru");
    expect(semua.map((e) => e.tujuan).sort()).toEqual([admin.email, "dua@contoh.test", "satu@contoh.test"].sort());
    expect(semua[0].isi).toContain(`/admin/pesanan/${nomorPesanan}`);
  });

  it("mengingatkan sekali saja, mulai 12 jam sebelum batas", async () => {
    const { orderId } = await pesan();
    const sisa = (jam: number) =>
      sanityServerClient
        .patch(orderId)
        .set({ batasTanganiAt: new Date(Date.now() + jam * 3_600_000).toISOString() })
        .commit();
    await sisa(13);
    expect(await ingatkanAdmin()).toBe(0);
    await sisa(11);
    const hasil = await Promise.all([ingatkanAdmin(), ingatkanAdmin()]);
    expect(hasil[0] + hasil[1]).toBe(1);
    expect(await ingatkanAdmin()).toBe(0);
    expect(await email("admin_pengingat")).toHaveLength(1);
  });

  it("tidak mengingatkan pesanan yang sudah ditangani atau sudah lewat batas", async () => {
    const ditangani = await pesan();
    await aturTarget(ditangani.orderId, { deadline: "2099-01-01", kesepakatan: "" });
    const lewat = await pesan();
    const atur = (id: string, jam: number) =>
      sanityServerClient
        .patch(id)
        .set({ batasTanganiAt: new Date(Date.now() + jam * 3_600_000).toISOString() })
        .commit();
    await atur(ditangani.orderId, 5);
    await atur(lewat.orderId, -1);
    expect(await ingatkanAdmin()).toBe(0);
    expect(await batalkanTakDitangani()).toBe(1);
  });
});
