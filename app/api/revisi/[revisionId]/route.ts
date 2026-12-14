import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi, bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { statusTerminal } from "@/lib/order-status";
import { satuDari } from "@/lib/validation";

const STATUS_REVISI = ["diajukan", "disetujui", "ditolak", "selesai"] as const;

export const PATCH = ruteAdmin<{ revisionId: string }>(
  { gagal: "Gagal memperbarui revisi" },
  async ({ request, params }) => {
    const o = await bacaJson(request);
    const status = wajib(satuDari(o.status, STATUS_REVISI, "Status revisi"));
    const revisi = await sanityServerClient.fetch<{ orderStatus?: string } | null>(
      `*[_type == "revision" && _id == $id][0]{ "orderStatus": order->status }`,
      { id: params.revisionId }
    );
    if (!revisi) throw new GalatApi(404, "Revisi tidak ditemukan");
    if (statusTerminal(revisi.orderStatus ?? "")) {
      throw new GalatApi(409, "Pesanan sudah final, revisi tidak bisa diubah");
    }
    await sanityServerClient.patch(params.revisionId).set({ status }).commit();
    return { status };
  }
);
