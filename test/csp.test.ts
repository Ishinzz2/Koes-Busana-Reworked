import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import { proxy } from "@/proxy";

const aturan = (alamat: string, nama: string) =>
  proxy(new NextRequest(`http://localhost${alamat}`))
    .headers.get("Content-Security-Policy")!
    .split("; ")
    .find((d) => d.startsWith(nama))!;

it("mengizinkan kebutuhan Studio tanpa melonggarkan halaman lain", () => {
  expect(aturan("/studio/structure", "connect-src")).toContain("https://sanity-cdn.com");
  expect(aturan("/studio/structure", "img-src")).toContain("https://lh3.googleusercontent.com");
  expect(aturan("/katalog", "connect-src")).not.toContain("sanity-cdn.com");
  expect(aturan("/katalog", "img-src")).not.toContain("googleusercontent");
});
