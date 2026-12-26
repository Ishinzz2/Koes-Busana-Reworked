import { expect, it } from "vitest";
import { buatSlug, slugUnik } from "@/lib/slug";

it("membuat alamat halaman dari nama dan menghindari yang sudah dipakai", () => {
  expect(buatSlug("  Kebaya Kutu Baru (Sâge) 3/4 ")).toBe("kebaya-kutu-baru-sage-3-4");
  expect(buatSlug("!!!")).toBe("");
  expect(slugUnik("test", ["kemeja"])).toBe("test");
  expect(slugUnik("test", ["test", "test-2"])).toBe("test-3");
});
