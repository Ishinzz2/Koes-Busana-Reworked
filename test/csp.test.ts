import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import { proxy } from "@/proxy";

const koneksi = (alamat: string) =>
  proxy(new NextRequest(`http://localhost${alamat}`))
    .headers.get("Content-Security-Policy")!
    .split("; ")
    .find((d) => d.startsWith("connect-src"))!;

it("mengizinkan Studio mengecek versi terbarunya, tanpa melonggarkan halaman lain", () => {
  expect(koneksi("/studio/structure")).toContain("https://sanity-cdn.com");
  expect(koneksi("/katalog")).not.toContain("sanity-cdn.com");
});
