import { describe, expect, it } from "vitest";
import { MAKS_BYTE_BUKTI, galatBerkas, kenaliGambar } from "@/lib/bukti";

const isi = (...awal: number[]) => Uint8Array.from([...awal, ...new Array(16).fill(0)]);

describe("kenaliGambar", () => {
  it("mengenali PNG, JPG, dan WebP dari isinya", () => {
    expect(kenaliGambar(isi(0x89, 0x50, 0x4e, 0x47))).toBe("png");
    expect(kenaliGambar(isi(0xff, 0xd8, 0xff))).toBe("jpg");
    const webp = new TextEncoder().encode("RIFF0000WEBPVP8 ");
    expect(kenaliGambar(webp)).toBe("webp");
  });

  it("menolak HTML dan SVG yang menyamar sebagai gambar", () => {
    expect(kenaliGambar(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(kenaliGambar(new TextEncoder().encode("<html><script>"))).toBeNull();
    expect(kenaliGambar(new Uint8Array())).toBeNull();
  });
});

describe("galatBerkas", () => {
  it("menerima tepat 1,5 MB dan menolak lebih dari itu", () => {
    expect(galatBerkas({ size: MAKS_BYTE_BUKTI, type: "image/png" })).toBeNull();
    expect(galatBerkas({ size: MAKS_BYTE_BUKTI + 1, type: "image/png" })).toContain("1,5 MB");
  });

  it("menolak tipe selain foto", () => {
    expect(galatBerkas({ size: 100, type: "application/pdf" })).toContain("PNG");
  });
});
