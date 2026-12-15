import { describe, expect, it } from "vitest";
import {
  buatTokenMentah,
  hashToken,
  kedaluwarsaPada,
  tokenMasihSah,
} from "@/lib/token";

describe("token sekali pakai", () => {
  it("menghasilkan token acak yang berbeda tiap panggilan", () => {
    expect(buatTokenMentah()).not.toBe(buatTokenMentah());
    expect(buatTokenMentah().length).toBeGreaterThanOrEqual(40);
  });

  it("hash bersifat deterministik, bukan token mentah, dan 64 hex", () => {
    const mentah = buatTokenMentah();
    expect(hashToken(mentah)).toBe(hashToken(mentah));
    expect(hashToken(mentah)).not.toBe(mentah);
    expect(hashToken(mentah)).toMatch(/^[0-9a-f]{64}$/);
  });

  it("masa berlaku mengikuti jenis token", () => {
    const dari = Date.parse("2026-01-01T00:00:00.000Z");
    expect(kedaluwarsaPada("reset_sandi", dari)).toBe("2026-01-01T01:00:00.000Z");
    expect(
      new Date(kedaluwarsaPada("verifikasi_email", dari)).getTime() - dari
    ).toBe(24 * 60 * 60 * 1000);
  });

  it("menolak token yang sudah dipakai, kedaluwarsa, atau tanpa batas", () => {
    const sekarang = Date.parse("2026-01-01T00:00:00.000Z");
    expect(
      tokenMasihSah({ expiresAt: "2026-01-01T00:30:00.000Z" }, sekarang)
    ).toBe(true);
    expect(
      tokenMasihSah(
        { expiresAt: "2026-01-01T00:30:00.000Z", usedAt: "2025-12-31T00:00:00.000Z" },
        sekarang
      )
    ).toBe(false);
    expect(
      tokenMasihSah({ expiresAt: "2025-12-31T00:00:00.000Z" }, sekarang)
    ).toBe(false);
    expect(tokenMasihSah({}, sekarang)).toBe(false);
  });
});
