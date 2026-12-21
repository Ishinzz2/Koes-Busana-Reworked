import { NextResponse } from "next/server";
import { idPrivat } from "@/sanity/lib/privat";
import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi, bacaJson, rutePengguna, wajib } from "@/lib/api";
import { penyimpananBuktiSiap, simpanBukti } from "@/lib/berkas";
import { MAKS_BYTE_BUKTI, MAKS_GAMBAR_REVISI, MAKS_TOTAL_REVISI, kenaliGambar } from "@/lib/bukti";
import { rujuk } from "@/lib/kunci";
import { bolehRevisi } from "@/lib/order-status";
import { teks } from "@/lib/validation";

type Lampiran = { gambar: File; catatan: string | null };

/** Isi pengajuan: JSON (teks saja) atau multipart (teks dan gambar). */
async function bacaPengajuan(request: Request): Promise<{ deskripsi: string; lampiran: Lampiran[] }> {
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) {
    const o = await bacaJson(request);
    return { deskripsi: wajib(teks(o.deskripsi, { min: 5, maks: 1000, label: "Isi revisi" })), lampiran: [] };
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAKS_TOTAL_REVISI + 200_000) {
    throw new GalatApi(413, "Total ukuran foto terlalu besar. Kurangi jumlah foto.");
  }
  const form = await request.formData().catch(() => null);
  if (!form) throw new GalatApi(400, "Data tidak valid");
  const gambar = form.getAll("gambar");
  const catatan = form.getAll("catatanGambar");
  if (gambar.length > MAKS_GAMBAR_REVISI) {
    throw new GalatApi(400, `Maksimal ${MAKS_GAMBAR_REVISI} foto per pengajuan`);
  }
  const lampiran = gambar.map((g, i) => {
    if (!(g instanceof File)) throw new GalatApi(400, "Lampiran harus berupa foto");
    if (g.size > MAKS_BYTE_BUKTI) throw new GalatApi(413, "Ukuran tiap foto maksimal 1,5 MB");
    const c = catatan[i];
    return {
      gambar: g,
      catatan: c ? wajib(teks(c, { maks: 300, label: `Catatan foto ${i + 1}` })) || null : null,
    };
  });
  return {
    deskripsi: wajib(teks(form.get("deskripsi"), { min: 5, maks: 1000, label: "Isi revisi" })),
    lampiran,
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

    // Semua gambar diperiksa dari isinya sebelum ada yang disimpan.
    const terbaca = await Promise.all(
      lampiran.map(async (l, i) => {
        const bytes = new Uint8Array(await l.gambar.arrayBuffer());
        const ekstensi = kenaliGambar(bytes);
        if (!ekstensi) throw new GalatApi(400, `Foto ${i + 1} bukan PNG, JPG, atau WebP yang valid`);
        return { bytes, ekstensi, catatan: l.catatan };
      })
    );
    const kunci = await Promise.all(terbaca.map((t) => simpanBukti(t.bytes, t.ekstensi, "revisi")));

    const id = idPrivat("revision");
    await sanityServerClient.create({
      _id: id,
      _type: "revision",
      order: rujuk(params.orderId),
      diajukanOleh: user.role === "admin" ? "admin" : "customer",
      deskripsi,
      status: "diajukan",
      createdAt: new Date().toISOString(),
      lampiran: kunci.map((k, i) => ({
        _key: k.split("/")[1].split(".")[0].slice(0, 12),
        _type: "lampiranRevisi",
        kunci: k,
        catatan: terbaca[i].catatan ?? undefined,
      })),
    });
    return NextResponse.json({ _id: id }, { status: 201 });
  }
);
