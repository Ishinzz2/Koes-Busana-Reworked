import { expect, it } from "vitest";
import { KELOMPOK_MENU } from "@/sanity/menu";
import { schemaTypes } from "@/sanity/schemaTypes";

it("menampilkan semua jenis data di Studio kecuali token masuk", () => {
  const menu = KELOMPOK_MENU.flatMap((k) => k.tipe.map(([nama]) => nama)).sort();
  const skema = schemaTypes.map((t) => t.name).filter((n) => n !== "authToken").sort();
  expect(menu).toEqual(skema);
});
