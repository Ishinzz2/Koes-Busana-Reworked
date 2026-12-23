import { NextResponse } from "next/server";
import { GalatApi, ruteAdmin, wajib } from "@/lib/api";
import { penyimpananBuktiSiap, simpanBukti } from "@/lib/berkas";
import { MAKS_BYTE_BUKTI, kenaliGambar } from "@/lib/bukti";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { notifikasiPesanan } from "@/lib/notify";
import { METODE_KEMBALI, labelMetodeKembali } from "@/lib/pengembalian";
import { catatPengembalian } from "@/lib/pengembalian-server";
import { angka, satuDari, tanggalIso, teks } from "@/lib/validation";

async function simpanFoto(foto: FormDataEntryValue | null): Promise<string | null> {
  if (!(foto instanceof File) || foto.size === 0) return null;
  if (!penyimpananBuktiSiap) throw new GalatApi(503, "Unggah foto belum aktif. Isi nomor referensinya saja.");
  if (foto.size > MAKS_BYTE_BUKTI) throw new GalatApi(413, "Ukuran foto maksimal 1,5 MB");
  const bytes = new Uint8Array(await foto.arrayBuffer());
  const ekstensi = kenaliGambar(bytes);
  if (!ekstensi) throw new GalatApi(400, "Berkas bukan foto PNG, JPG, atau WebP yang valid");
  return simpanBukti(bytes, ekstensi);
}

/** Admin mencatat uang yang sudah dikembalikan. Sistem ini tidak memindahkan uang. */
export const POST = ruteAdmin<{ orderId: string }>(
  { gagal: "Gagal mencatat pengembalian dana" },
  async ({ request, params, user }) => {
    if (Number(request.headers.get("content-length") ?? 0) > MAKS_BYTE_BUKTI + 100_000) {
      throw new GalatApi(413, "Ukuran foto maksimal 1,5 MB");
    }
    const form = await request.formData().catch(() => null);
    if (!form) throw new GalatApi(400, "Data tidak valid");
    const rupiah = (kunci: string, label: string) =>
      wajib(angka(Number(form.get(kunci) || NaN), { min: 1, maks: 1_000_000_000, bulat: true, label }));

    const jumlah = rupiah("jumlah", "Jumlah");
    const sisaDilihat = rupiah("sisaDilihat", "Sisa pengembalian");
    const tanggal = wajib(tanggalIso(form.get("tanggal"), "Tanggal pengembalian"));
    const metode = wajib(satuDari(form.get("metode"), METODE_KEMBALI, "Cara pengembalian"));
    const referensi = wajib(teks(form.get("referensi") ?? "", { maks: 120, label: "Nomor referensi" })) || null;
    const buktiKunci = await simpanFoto(form.get("bukti"));
    if (metode !== "tunai" && !referensi && !buktiKunci) {
      throw new GalatApi(400, "Isi nomor referensi atau lampirkan foto bukti");
    }

    const hasil = await catatPengembalian(
      params.orderId,
      { jumlah, tanggal, metode, referensi, buktiKunci, sisaDilihat },
      user._id
    );
    await notifikasiPesanan({
      orderId: params.orderId,
      peristiwa: "dana_dikembalikan",
      subjek: `Dana pesanan ${hasil.nomorPesanan} dikembalikan`,
      isi:
        `Kami sudah mengembalikan ${formatRupiah(jumlah)} untuk pesanan ${hasil.nomorPesanan} pada ${formatTanggal(tanggal)}. ` +
        `Cara: ${labelMetodeKembali[metode]}${referensi ? `, referensi ${referensi}` : ""}.` +
        (hasil.sisa > 0 ? ` Sisa ${formatRupiah(hasil.sisa)} menyusul.` : ""),
    });
    return NextResponse.json(hasil, { status: 201 });
  }
);
