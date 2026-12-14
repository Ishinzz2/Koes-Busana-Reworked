import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { modeLokal } from "@/sanity/lib/konfigurasi";
import { siteUrl } from "@/lib/site";

/**
 * Klien Midtrans Snap (redirect) untuk QRIS dan GoPay.
 *
 * Memakai REST langsung karena hanya dua panggilan yang dibutuhkan. Tanpa
 * MIDTRANS_SERVER_KEY, mode lokal memakai simulasi; di luar mode lokal metode
 * ini dinonaktifkan dan tidak pernah berpura-pura berhasil.
 */

const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim() ?? "";
const produksi = process.env.MIDTRANS_IS_PRODUCTION === "true";

export const midtransSiap = serverKey !== "";
export const simulasiBayar = !midtransSiap && modeLokal && !process.env.VERCEL;
export const bayarOnlineAktif = midtransSiap || simulasiBayar;

/** Batas waktu menyelesaikan pembayaran online. */
export const BATAS_BAYAR_MENIT = 60;

const urlSnap = produksi
  ? "https://app.midtrans.com/snap/v1/transactions"
  : "https://app.sandbox.midtrans.com/snap/v1/transactions";
const urlApi = produksi ? "https://api.midtrans.com/v2" : "https://api.sandbox.midtrans.com/v2";

const KANAL = { qris: ["other_qris"], gopay: ["gopay"] } as const;

const kepala = () => ({
  Accept: "application/json",
  "Content-Type": "application/json",
  Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`,
});

export async function buatTransaksiSnap(input: {
  midtransOrderId: string;
  jumlah: number;
  metode: "qris" | "gopay";
  nama: string;
  email?: string | null;
  telepon: string;
  nomorPesanan: string;
}): Promise<string> {
  const res = await fetch(urlSnap, {
    method: "POST",
    headers: kepala(),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({
      transaction_details: { order_id: input.midtransOrderId, gross_amount: input.jumlah },
      enabled_payments: KANAL[input.metode],
      customer_details: {
        first_name: input.nama,
        phone: input.telepon,
        ...(input.email ? { email: input.email } : {}),
      },
      callbacks: { finish: `${siteUrl}/pesanan-saya/${input.nomorPesanan}` },
      expiry: { duration: BATAS_BAYAR_MENIT, unit: "minute" },
    }),
  });
  const data = (await res.json().catch(() => null)) as {
    redirect_url?: string;
    error_messages?: string[];
  } | null;
  if (!res.ok || !data?.redirect_url) {
    throw new Error(`Midtrans ${res.status}: ${data?.error_messages?.join(", ") ?? "tanpa rincian"}`);
  }
  return data.redirect_url;
}

export type StatusMidtrans = {
  status_code: string;
  order_id: string;
  gross_amount: string;
  transaction_status: string;
  fraud_status?: string;
};

/** Baca status langsung dari Midtrans. Null bila pelanggan belum memilih cara bayar. */
export async function ambilStatusMidtrans(id: string): Promise<StatusMidtrans | null> {
  const res = await fetch(`${urlApi}/${encodeURIComponent(id)}/status`, {
    headers: kepala(),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await res.json().catch(() => null)) as StatusMidtrans | null;
  if (res.status === 404 || data?.status_code === "404") return null;
  if (!res.ok || !data?.transaction_status) {
    throw new Error(`Status Midtrans gagal dibaca (${res.status})`);
  }
  return data;
}

/** Tanda tangan webhook: SHA512(order_id + status_code + gross_amount + ServerKey). */
export function tandaTanganSah(n: Record<string, unknown>, kunci = serverKey): boolean {
  if (!kunci || typeof n.signature_key !== "string") return false;
  const harapan = createHash("sha512")
    .update(`${n.order_id}${n.status_code}${n.gross_amount}${kunci}`)
    .digest();
  const aktual = Buffer.from(n.signature_key, "hex");
  return aktual.length === harapan.length && timingSafeEqual(aktual, harapan);
}

export type KeputusanBayar = "valid" | "pending" | "ditolak" | "kedaluwarsa";

/** Terjemahkan status Midtrans. Status yang tidak dikenal dianggap menunggu. */
export function keputusanDari(
  s: Pick<StatusMidtrans, "transaction_status" | "fraud_status">
): KeputusanBayar {
  switch (s.transaction_status) {
    case "settlement":
    case "capture":
      return !s.fraud_status || s.fraud_status === "accept" ? "valid" : "pending";
    case "expire":
      return "kedaluwarsa";
    case "deny":
    case "cancel":
    case "failure":
    case "refund":
      return "ditolak";
    default:
      return "pending";
  }
}
