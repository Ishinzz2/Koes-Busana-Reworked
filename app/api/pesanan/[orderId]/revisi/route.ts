import { NextResponse } from "next/server";
import { idPrivat } from "@/sanity/lib/privat";
import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi, bacaJson, rutePengguna, wajib } from "@/lib/api";
import { penyimpananBuktiSiap } from "@/lib/berkas";
import { rujuk } from "@/lib/kunci";
import { bacaFormUnggahan, bacaLampiran, simpanLampiran } from "@/lib/lampiran";
import { bolehRevisi } from "@/lib/order-status";
import { teks } from "@/lib/validation";

/** Isi pengajuan: JSON (teks saja) atau multipart (teks dan gambar). */
async function bacaPengajuan(request: Request) {
  const multipart = request.headers.get("content-type")?.startsWith("multipart/form-data");
  const form = multipart ? await bacaFormUnggahan(request) : null;
  const deskripsi = form ? form.get("deskripsi") : (await bacaJson(request)).deskripsi;
  return {
    deskripsi: wajib(teks(deskripsi, { min: 5, maks: 1000, label: "Isi revisi" })),
    lampiran: form ? await bacaLampiran(form) : [],
  };
}

export const POST = rutePengguna<{ orderId: string }>(
  { gagal: "Gagal mengajukan revisi", batas: { aksi: "revisi", jumlah: 10, menit: 60 } },
  async ({ request, params, user }) => {
    const { deskripsi, lampiran } = await bacaPengajuan(request);
    if (lampiran.length > 0 && !penyimpananBuktiSiap) {
      throw new GalatApi(503, "Unggah foto belum aktif. Kirim fotonya lewat WhatsApp.");
    }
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
      lampiran: await simpanLampiran(lampiran, "revisi"),
    });
    return NextResponse.json({ _id: id }, { status: 201 });
  }
);
