import { NextResponse } from "next/server";
import { GalatApi, rutePengguna, wajib } from "@/lib/api";
import { penyimpananBuktiSiap, simpanBukti } from "@/lib/berkas";
import { MAKS_BYTE_BUKTI, kenaliGambar } from "@/lib/bukti";
import { kirimBuktiTransfer } from "@/lib/payments";
import { satuDari, teks } from "@/lib/validation";
import { sanityServerClient } from "@/sanity/lib/server";

/** Unggah bukti transfer. Nominal dihitung server dari tagihan. */
export const POST = rutePengguna(
  { gagal: "Gagal mengirim bukti pembayaran", batas: { aksi: "bukti-bayar", jumlah: 10, menit: 60 } },
  async ({ request, user }) => {
    if (!penyimpananBuktiSiap) {
      throw new GalatApi(503, "Unggah bukti belum aktif. Hubungi kami lewat WhatsApp.");
    }
    // Tolak lebih awal sebelum seluruh isi dibaca ke memori.
    if (Number(request.headers.get("content-length") ?? 0) > MAKS_BYTE_BUKTI + 100_000) {
      throw new GalatApi(413, "Ukuran foto maksimal 1,5 MB");
    }
    const form = await request.formData().catch(() => null);
    const berkas = form?.get("bukti");
    if (!form || !(berkas instanceof File)) throw new GalatApi(400, "Foto bukti wajib dilampirkan");
    if (berkas.size > MAKS_BYTE_BUKTI) throw new GalatApi(413, "Ukuran foto maksimal 1,5 MB");

    const orderId = wajib(teks(form.get("orderId"), { min: 1, maks: 120, label: "Pesanan" }));
    const jenis = wajib(satuDari(form.get("jenis"), ["dp", "pelunasan", "penuh"] as const, "Jenis"));
    const catatan = form.get("catatan")
      ? wajib(teks(form.get("catatan"), { maks: 300, label: "Catatan" }))
      : null;

    // Diperiksa sebelum fotonya disimpan, supaya pesanan orang lain tidak bisa dipakai menitip berkas.
    const pemilik = await sanityServerClient.fetch<string | null>(
      `*[_type == "order" && _id == $id][0].user._ref`,
      { id: orderId }
    );
    if (!pemilik || (user.role !== "admin" && pemilik !== user._id)) {
      throw new GalatApi(404, "Pesanan tidak ditemukan");
    }

    const bytes = new Uint8Array(await berkas.arrayBuffer());
    const ekstensi = kenaliGambar(bytes);
    if (!ekstensi) throw new GalatApi(400, "Berkas bukan foto PNG, JPG, atau WebP yang valid");

    const buktiKunci = await simpanBukti(bytes, ekstensi);
    const hasil = await kirimBuktiTransfer(user, { orderId, jenis, buktiKunci, catatan });
    return NextResponse.json(hasil, { status: 201 });
  }
);
