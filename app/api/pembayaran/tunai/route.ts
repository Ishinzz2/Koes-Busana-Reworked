import { bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { catatTunai } from "@/lib/payments";
import { satuDari, teks } from "@/lib/validation";

export const POST = ruteAdmin({ gagal: "Gagal mencatat tunai" }, async ({ request, user }) => {
  const o = await bacaJson(request);
  return catatTunai(
    user,
    wajib(teks(o.orderId, { min: 1, maks: 120, label: "Pesanan" })),
    wajib(satuDari(o.jenis, ["dp", "pelunasan", "penuh"] as const, "Jenis"))
  );
});
