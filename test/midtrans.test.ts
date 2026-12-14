import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { keputusanDari, tandaTanganSah } from "@/lib/midtrans";

const kunci = "kunci-uji";
const notifikasi = { order_id: "KB-1", status_code: "200", gross_amount: "92500.00" };
const signature_key = createHash("sha512").update(`KB-120092500.00${kunci}`).digest("hex");

describe("tandaTanganSah", () => {
  it("menerima tanda tangan yang cocok", () => {
    expect(tandaTanganSah({ ...notifikasi, signature_key }, kunci)).toBe(true);
  });

  it("menolak nominal yang diubah, tanda tangan kosong, dan kunci kosong", () => {
    expect(tandaTanganSah({ ...notifikasi, gross_amount: "1.00", signature_key }, kunci)).toBe(false);
    expect(tandaTanganSah(notifikasi, kunci)).toBe(false);
    expect(tandaTanganSah({ ...notifikasi, signature_key }, "")).toBe(false);
  });
});

describe("keputusanDari", () => {
  it("menganggap settlement sebagai valid", () => {
    expect(keputusanDari({ transaction_status: "settlement" })).toBe("valid");
  });

  it("menahan transaksi yang masih ditinjau", () => {
    expect(keputusanDari({ transaction_status: "capture", fraud_status: "challenge" })).toBe("pending");
    expect(keputusanDari({ transaction_status: "status-baru" })).toBe("pending");
  });

  it("membedakan kedaluwarsa dan ditolak", () => {
    expect(keputusanDari({ transaction_status: "expire" })).toBe("kedaluwarsa");
    expect(keputusanDari({ transaction_status: "deny" })).toBe("ditolak");
  });
});
