import { expect, it } from "vitest";
import { KELOMPOK_MENU } from "@/sanity/menu";
import { schemaTypes } from "@/sanity/schemaTypes";

it("menampilkan semua jenis data di Studio kecuali token masuk", () => {
  const menu = [...new Set(KELOMPOK_MENU.flatMap((k) => k.tipe.map(([nama]) => nama)))].sort();
  const skema = schemaTypes.map((t) => t.name).filter((n) => n !== "authToken").sort();
  expect(menu).toEqual(skema);
});

it("memisahkan akun admin dan pelanggan", () => {
  const akun = KELOMPOK_MENU.flatMap((k) => k.tipe).filter(([nama]) => nama === "user");
  expect(akun.map(([, judul]) => judul)).toEqual(["Admin", "Pelanggan"]);
});
