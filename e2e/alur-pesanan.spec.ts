import { expect, test, type Browser, type Page } from "@playwright/test";
import { AKUN_CONTOH } from "../data/contoh";
import { CRON_UJI } from "../playwright.config";

// Alur pelanggan dan admin di browser sungguhan, di atas mode lokal.

test.beforeEach(async ({ request }) => {
  // Pengaman: berhenti sebelum menulis apa pun bila server ternyata memakai data asli.
  // Studio hanya dialihkan ke panel admin di mode lokal.
  const studio = await request.get("/studio", { maxRedirects: 0 });
  expect(studio.status()).toBe(307);
  expect(studio.headers().location).toBe("/admin");
});

async function masuk(page: Page, peran: keyof typeof AKUN_CONTOH, lanjut: string) {
  await page.goto(`/masuk?lanjut=${encodeURIComponent(lanjut)}`);
  await page.getByLabel("Email").fill(AKUN_CONTOH[peran].email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(AKUN_CONTOH[peran].sandi);
  await page.locator("form").getByRole("button", { name: "Masuk", exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/masuk"));
}

async function halamanAdmin(browser: Browser, lanjut: string) {
  const page = await (await browser.newContext()).newPage();
  await masuk(page, "admin", lanjut);
  return page;
}

/** Pesan satu Kemeja Linen (Rp185.000) dengan DP lewat QRIS. Mengembalikan nomor pesanan. */
async function pesanDenganDp(page: Page, persen = 50) {
  await page.goto("/pesanan?produk=kemeja-linen-natural&ukuran=M&jumlah=1");
  await page.getByRole("radio", { name: /Ambil langsung di butik/ }).check();
  await page.getByRole("button", { name: "Lanjut ke Metode Pembayaran" }).click();
  await page.getByRole("radio", { name: new RegExp(`Bayar DP \\(${persen}%\\)`) }).check();
  await page.getByRole("radio", { name: /QRIS/ }).check();
  await page.getByRole("button", { name: /^Konfirmasi & Bayar/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(`DP ${persen}%`)).toBeVisible();
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Kirim pesanan" }).click();
  await page.waitForURL(/\/pesanan-saya\/KB-/);
  return new URL(page.url()).pathname.split("/").at(-1)!;
}

const bannerDp = (page: Page) => page.getByRole("region", { name: "Status uang muka" });

test("memesan, membayar DP, lalu melunasi", async ({ page, browser }) => {
  await masuk(page, "pelanggan", "/katalog");
  const nomor = await pesanDenganDp(page);

  await expect(page.getByRole("timer")).toContainText("Sisa waktu bayar");
  await expect(bannerDp(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Pembayaran berhasil" }).click();

  await expect(bannerDp(page)).toContainText("belum lunas");
  await expect(bannerDp(page)).toContainText("Rp 92.500");
  await page.goto(`/invoice/${nomor}`);
  await expect(bannerDp(page)).toBeVisible();

  await page.goto(`/pesanan-saya/${nomor}`);
  await page.getByRole("radio", { name: /^QRIS/ }).check();
  await page.getByRole("button", { name: /^Bayar .*dengan QRIS$/ }).click();
  await page.waitForURL(/\/simulasi-bayar\//);
  await page.getByRole("button", { name: "Simulasikan berhasil" }).click();

  await expect(page.getByText("Pesanan ini sudah lunas")).toBeVisible();
  await expect(bannerDp(page)).toHaveCount(0);
  await page.goto(`/invoice/${nomor}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("INV-");
  await expect(bannerDp(page)).toHaveCount(0);

  const admin = await halamanAdmin(browser, `/admin/pesanan/${nomor}`);
  await expect(admin.getByText("Pelunasan · Rp 92.500")).toBeVisible();
  await expect(admin.getByText(/^Tangani sebelum/)).toBeVisible();
});

test("membatalkan pesanan berbayar dan mencatat pengembalian dana", async ({ page, browser }) => {
  await masuk(page, "pelanggan", "/katalog");
  const nomor = await pesanDenganDp(page);
  await page.getByRole("button", { name: "Pembayaran berhasil" }).click();
  await expect(bannerDp(page)).toBeVisible();

  const admin = await halamanAdmin(browser, `/admin/pesanan/${nomor}`);
  await admin.getByRole("button", { name: "Ubah status" }).click();
  await admin.getByLabel("Status baru").selectOption("dibatalkan");
  await admin.getByLabel("Alasan pembatalan").fill("Bahan habis");
  await admin.getByRole("button", { name: "Batalkan pesanan" }).click();
  await expect(admin.getByText(/^Kembalikan Rp\s?92\.500 ke pelanggan$/)).toBeVisible();

  await admin.goto("/admin");
  await expect(admin.getByText("Dana perlu dikembalikan")).toBeVisible();
  await admin.getByRole("link", { name: nomor }).first().click();
  await admin.getByRole("button", { name: "Catat pengembalian" }).click();
  await admin.getByRole("button", { name: "Simpan catatan" }).click();
  await expect(admin.getByRole("dialog").getByRole("alert")).toContainText("nomor referensi");
  await admin.getByLabel("Nomor referensi").fill("TRX-12345");
  await admin.getByRole("button", { name: "Simpan catatan" }).click();
  await expect(admin.getByText("Dana dikembalikan")).toBeVisible();
  await expect(admin.getByRole("button", { name: "Catat pengembalian" })).toHaveCount(0);

  await page.reload();
  await expect(page.getByText("Transfer bank · TRX-12345")).toBeVisible();
  await expect(page.getByText("Dana yang akan dikembalikan")).toHaveCount(0);
});

test("mengubah pengaturan toko tanpa mengubah pesanan lama", async ({ page, browser }) => {
  await masuk(page, "pelanggan", "/katalog");
  const lama = await pesanDenganDp(page);

  const admin = await halamanAdmin(browser, "/admin/pengaturan");
  await admin.getByLabel("DP (%)").fill("30");
  await admin.getByLabel("Jam buka").fill("Setiap hari, 08.00–20.00");
  await admin.getByLabel("Lingkar dada Pria dan umum M", { exact: true }).fill("101,5");
  await admin.getByRole("button", { name: "Simpan pengaturan" }).click();
  await expect(admin.getByText("Pengaturan tersimpan")).toBeVisible();

  // Halaman statis ikut berubah tanpa build ulang.
  await page.goto("/syarat");
  await expect(page.getByText(/setelah DP 30% diterima/)).toBeVisible();
  await expect(page.getByRole("contentinfo")).toContainText("Setiap hari, 08.00–20.00");
  await page.goto(`/pesanan-saya/${lama}`);
  await expect(page.getByText("DP 50%", { exact: true })).toBeVisible();

  const baru = await pesanDenganDp(page, 30);
  await page.goto(`/invoice/${baru}`);
  await expect(page.getByText("DP minimum 30%", { exact: true })).toBeVisible();
});

test("cron hanya menerima kunci yang benar", async ({ request }) => {
  expect((await request.get("/api/cron/outbox")).status()).toBe(401);
  const sah = await request.get("/api/cron/outbox", { headers: { Authorization: `Bearer ${CRON_UJI}` } });
  expect(sah.status()).toBe(200);
  expect(await sah.json()).toMatchObject({ batas: { pesanan: 0, pengingat: 0 } });
});

test("panduan ukuran dan form pemesanan muat di layar ponsel", async ({ page }) => {
  const lebar = () => page.evaluate(() => document.documentElement.scrollWidth);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/panduan-ukuran");
  await page.getByLabel("Pakaian yang dijahit").selectOption("rok");
  await expect(page.getByRole("list", { name: "Titik ukur" }).getByRole("button")).toHaveCount(4);
  await page.getByRole("button", { name: "Berikutnya" }).click();
  await expect(page.getByText("2 dari 4")).toBeVisible();
  expect(await lebar()).toBeLessThanOrEqual(375);

  await masuk(page, "pelanggan", "/katalog");
  await page.goto("/pesanan?produk=kemeja-linen-natural&ukuran=M&jumlah=1");
  await page.getByRole("radio", { name: /Ukuran badan sendiri/ }).check();
  await expect(page.getByRole("textbox", { name: /^Lingkar leher/ })).toBeVisible();
  expect(await lebar()).toBeLessThanOrEqual(375);
});
