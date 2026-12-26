import { expect, it } from "vitest";
import { MENU_DATA, MENU_KONTEN } from "@/sanity/menu";
import { tipePublik } from "@/sanity/lib/privat";
import { schemaTypes } from "@/sanity/schemaTypes";
import { sanityServerClient } from "@/sanity/lib/server";

type Daftar = (typeof MENU_KONTEN)[number];
const ratakan = (d: Daftar): Daftar[] => [d, ...(d.rincian ?? []).flatMap(ratakan)];
const data = MENU_DATA.flatMap((k) => k.isi.filter((x) => x !== "garis")).flatMap(ratakan);
const semua = [...MENU_KONTEN, ...data];

it("menu utama hanya berisi yang bisa diubah, sisanya hanya dilihat", () => {
  expect(MENU_KONTEN.every((d) => tipePublik(d.tipe))).toBe(true);
  expect(data.some((d) => tipePublik(d.tipe))).toBe(false);
});

it("semua jenis data bisa dibuka di Studio kecuali token masuk", () => {
  const menu = [...new Set(semua.map((d) => d.tipe))].sort();
  const skema = schemaTypes.map((t) => t.name).filter((n) => n !== "authToken").sort();
  expect(menu).toEqual(skema);
});

it("setiap status pesanan masuk tepat satu tahap", async () => {
  const tahap = MENU_DATA.find((k) => k.id === "pesanan")!.isi.filter(
    (x): x is Daftar => x !== "garis" && !!x.saring?.includes("status")
  );
  for (const status of ["baru", "dipotong", "dijahit", "finishing", "siap", "selesai", "dibatalkan"]) {
    const cocok = await Promise.all(
      tahap.map((t) =>
        sanityServerClient.fetch<number>(`count([{"status": $status}][${t.saring}])`, { status })
      )
    );
    expect(cocok.reduce((a, b) => a + b), status).toBe(1);
  }
});

it("semua syarat saringan adalah GROQ yang sah dan id di satu daftar tidak kembar", async () => {
  for (const d of semua) {
    await sanityServerClient.fetch(`*[_type == $tipe && ${d.saring ?? "true"}]._id`, { tipe: d.tipe, id: "x" });
  }
  for (const k of MENU_DATA) {
    const id = k.isi.filter((x) => x !== "garis").map((x) => x.id);
    expect(new Set(id).size).toBe(id.length);
  }
});
