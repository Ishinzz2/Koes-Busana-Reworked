import { expect, it } from "vitest";
import { MENU_STUDIO } from "@/sanity/menu";
import { schemaTypes } from "@/sanity/schemaTypes";
import { sanityServerClient } from "@/sanity/lib/server";

type Daftar = Exclude<(typeof MENU_STUDIO)[number]["isi"][number], "garis">;
const ratakan = (d: Daftar): Daftar[] => [d, ...(d.rincian ?? []).flatMap(ratakan)];
const semua = MENU_STUDIO.flatMap((k) => k.isi.filter((x) => x !== "garis")).flatMap(ratakan);

it("semua jenis data bisa dibuka di Studio kecuali token masuk", () => {
  const menu = [...new Set(semua.map((d) => d.tipe))].sort();
  const skema = schemaTypes.map((t) => t.name).filter((n) => n !== "authToken").sort();
  expect(menu).toEqual(skema);
});

it("setiap status pesanan masuk tepat satu tahap", async () => {
  const tahap = MENU_STUDIO.find((k) => k.id === "pesanan")!.isi.filter(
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
  for (const k of MENU_STUDIO) {
    const id = k.isi.filter((x) => x !== "garis").map((x) => x.id);
    expect(new Set(id).size).toBe(id.length);
  }
});
