import { describe, expect, it } from "vitest";
import { formatNomorWa } from "@/lib/site";

describe("formatNomorWa", () => {
  it("memformat nomor 13 digit menjadi kelompok 3-4-sisa", () => {
    expect(formatNomorWa("6281234567890")).toBe("+62 812-3456-7890");
  });

  it("membersihkan spasi dan tanda plus", () => {
    expect(formatNomorWa(" +62 812-3456-7890 ")).toBe("+62 812-3456-7890");
  });

  it("mengembalikan apa adanya bila lebih pendek dari 3 digit", () => {
    expect(formatNomorWa("08")).toBe("08");
  });

  it("menangani nomor dengan digit tidak lengkap", () => {
    const hasil = formatNomorWa("628123456");
    expect(hasil.startsWith("+62 ")).toBe(true);
    expect(hasil.includes("-")).toBe(true);
  });
});