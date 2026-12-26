import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, expect, it } from "vitest";
import { katalogBerubah } from "@/lib/katalog-segar";
import { sanityServerClient } from "@/sanity/lib/server";

const folder = mkdtempSync(path.join(tmpdir(), "koes-"));
process.env.KOES_FOLDER_DATA = folder;
afterAll(() => rmSync(folder, { recursive: true, force: true }));

it("hanya menyegarkan situs saat katalog benar-benar berubah", async () => {
  expect(await katalogBerubah()).toBe(true);
  expect(await katalogBerubah()).toBe(false);
  await sanityServerClient.create({ _id: "produk-baru", _type: "product", name: "Baru" });
  expect(await katalogBerubah()).toBe(true);
  expect(await katalogBerubah()).toBe(false);
});
