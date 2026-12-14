import { beforeEach, describe, expect, it } from "vitest";
import {
  ambilIp,
  cekRateLimit,
  kunciRateLimit,
  resetRateLimitMemori,
} from "@/lib/rate-limit";

// cekRateLimit sekarang async karena bisa memakai Redis (Upstash).
// Tanpa env Upstash, backend jatuh ke memori proses dan perilakunya sama
// seperti sebelumnya (sliding window sederhana).

beforeEach(() => {
  resetRateLimitMemori();
});

describe("cekRateLimit", () => {
  it("permintaan pertama di dalam jendela diperbolehkan", async () => {
    const hasil = await cekRateLimit("kunci-a", 3, 60_000);
    expect(hasil.boleh).toBe(true);
    expect(hasil.sisa).toBe(2);
    expect(hasil.backend).toBe("memory");
  });

  it("menolak setelah melewati batas", async () => {
    await cekRateLimit("kunci-b", 2, 60_000); // 1
    const kedua = await cekRateLimit("kunci-b", 2, 60_000); // 2
    const ketiga = await cekRateLimit("kunci-b", 2, 60_000); // menolak
    expect(kedua.boleh).toBe(true);
    expect(ketiga.boleh).toBe(false);
    expect(ketiga.resetDetik).toBeGreaterThan(0);
  });

  it("kunci berbeda tidak saling memengaruhi", async () => {
    await cekRateLimit("kunci-c", 1, 60_000);
    expect((await cekRateLimit("kunci-d", 1, 60_000)).boleh).toBe(true);
  });

  it("sisa menurun setiap permintaan", async () => {
    const pertama = await cekRateLimit("kunci-e", 5, 60_000);
    const kedua = await cekRateLimit("kunci-e", 5, 60_000);
    expect(pertama.sisa).toBe(4);
    expect(kedua.sisa).toBe(3);
  });

  it("jendela kedaluwarsa mengizinkan permintaan lagi", async () => {
    await cekRateLimit("kunci-f", 1, 30);
    const ditolak = await cekRateLimit("kunci-f", 1, 30);
    expect(ditolak.boleh).toBe(false);
    await new Promise((r) => setTimeout(r, 60));
    const lagi = await cekRateLimit("kunci-f", 1, 30);
    expect(lagi.boleh).toBe(true);
  });
});

describe("ambilIp", () => {
  it("mengambil IP pertama dari x-forwarded-for", () => {
    const request = new Request("https://example.com", {
      headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" },
    });
    expect(ambilIp(request)).toBe("1.2.3.4");
  });

  it("fallback ke x-real-ip", () => {
    const request = new Request("https://example.com", {
      headers: { "x-real-ip": "9.9.9.9" },
    });
    expect(ambilIp(request)).toBe("9.9.9.9");
  });

  it("fallback ke label tidak-diketahui", () => {
    const request = new Request("https://example.com");
    expect(ambilIp(request)).toBe("tidak-diketahui");
  });
});

describe("kunciRateLimit", () => {
  it("menyusun kunci dari aksi dan IP", () => {
    const request = new Request("https://example.com", {
      headers: { "x-forwarded-for": "1.1.1.1" },
    });
    expect(kunciRateLimit(request, "login")).toBe("login:1.1.1.1");
    expect(kunciRateLimit(request, "login", "user123")).toBe(
      "login:1.1.1.1:user123"
    );
  });
});
