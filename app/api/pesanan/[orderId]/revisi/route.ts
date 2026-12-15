import { NextResponse } from "next/server";
import { idPrivat } from "@/sanity/lib/privat";
import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi, bacaJson, rutePengguna, wajib } from "@/lib/api";
import { rujuk } from "@/lib/kunci";
import { bolehRevisi } from "@/lib/order-status";
import { teks } from "@/lib/validation";

export const POST = rutePengguna<{ orderId: string }>(
  { gagal: "Gagal mengajukan revisi", batas: { aksi: "revisi", jumlah: 10, menit: 60 } },
  async ({ request, params, user }) => {
    const o = await bacaJson(request);
    const deskripsi = wajib(teks(o.deskripsi, { min: 5, maks: 1000, label: "Isi revisi" }));
    const order = await sanityServerClient.fetch<{ status: string; userId: string } | null>(
      `*[_type == "order" && _id == $id][0]{ status, "userId": user._ref }`,
      { id: params.orderId }
    );
    if (!order || (user.role !== "admin" && order.userId !== user._id)) {
      throw new GalatApi(404, "Pesanan tidak ditemukan");
    }
    if (!bolehRevisi(order.status)) {
      throw new GalatApi(409, "Pesanan yang sudah selesai atau dibatalkan tidak bisa direvisi");
    }
    const id = idPrivat("revision");
    await sanityServerClient.create({
      _id: id,
      _type: "revision",
      order: rujuk(params.orderId),
      diajukanOleh: user.role === "admin" ? "admin" : "customer",
      deskripsi,
      status: "diajukan",
      createdAt: new Date().toISOString(),
    });
    return NextResponse.json({ _id: id }, { status: 201 });
  }
);
