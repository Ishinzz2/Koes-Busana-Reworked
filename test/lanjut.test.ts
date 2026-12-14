import { describe, expect, it } from "vitest";
import { tujuanAman } from "@/lib/lanjut";

describe("tujuanAman", () => {
  it("meneruskan path di situs ini", () => {
    expect(tujuanAman("/pesanan?produk=jaket")).toBe("/pesanan?produk=jaket");
  });

  it.each(["https://jahat.test", "//jahat.test", "/\\jahat.test", "javascript:alert(1)", undefined, ["/a"]])(
    "mengabaikan %s",
    (nilai) => expect(tujuanAman(nilai)).toBe("/akun")
  );
});
