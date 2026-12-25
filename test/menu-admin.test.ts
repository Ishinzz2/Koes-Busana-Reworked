import { globSync } from "node:fs";
import { expect, it } from "vitest";
import { MENU_ADMIN, menuAktif } from "@/components/admin/menu-admin";

it("setiap halaman admin punya tempat di menu, dan setiap menu punya halaman", () => {
  const halaman = globSync("app/admin/**/page.tsx")
    .map((f) => "/" + f.replaceAll("\\", "/").replace(/^app\//, "").replace(/\/?page\.tsx$/, ""))
    .sort();
  for (const h of halaman) expect(menuAktif(h).menu, h).toBeDefined();
  for (const t of MENU_ADMIN.flatMap((m) => [m, ...(m.tab ?? [])])) expect(halaman).toContain(t.href);
});

it("menandai menu dan tab yang sedang dibuka", () => {
  const label = (p: string) => [menuAktif(p).menu?.label, menuAktif(p).tab?.label];
  expect(label("/admin")).toEqual(["Ringkasan", undefined]);
  expect(label("/admin/deadline")).toEqual(["Pesanan", "Deadline"]);
  expect(label("/admin/pesanan/KB-1")).toEqual(["Pesanan", "Daftar pesanan"]);
  expect(label("/admin/inventaris")).toEqual(["Produk dan stok", "Stok bahan"]);
});
