import { NextResponse } from "next/server";
import { GalatApi, rutePengguna, wajib } from "@/lib/api";
import { bacaDataPesanan } from "@/lib/baca-pesanan";
import { penyimpananBuktiSiap } from "@/lib/berkas";
import { ANGGARAN, namaDesain, type Anggaran, type DesainCustom } from "@/lib/desain";
import { tanggalWib } from "@/lib/format";
import { PEMAKAI, jenisDariSlug } from "@/lib/jenis";
import { bacaFormUnggahan, bacaLampiran, simpanLampiran } from "@/lib/lampiran";
import { kabariPesananBaru, notifikasiPesanan } from "@/lib/notify";
import { buatPesananDesain } from "@/lib/pesanan-tulis";
import { angka, objek, satuDari, tanggalIso, teks } from "@/lib/validation";

function bacaDesain(nilai: unknown): { desain: DesainCustom; jenis: NonNullable<ReturnType<typeof jenisDariSlug>> } {
  const o = wajib(objek(nilai));
  const jenis = typeof o.jenis === "string" ? jenisDariSlug(o.jenis) : null;
  if (!jenis) throw new GalatApi(400, "Pilih jenis baju");
  const untuk = wajib(satuDari(o.untuk, PEMAKAI, "Pemakai"));
  if (!jenis.untuk.includes(untuk)) throw new GalatApi(400, "Jenis baju dan pemakainya tidak cocok");
  const dibutuhkan = o.dibutuhkan ? wajib(tanggalIso(o.dibutuhkan, "Tanggal dibutuhkan")) : null;
  if (dibutuhkan && dibutuhkan <= tanggalWib()) throw new GalatApi(400, "Pilih tanggal dibutuhkan mulai besok");
  return {
    jenis,
    desain: {
      jenis: jenis.nama,
      untuk,
      deskripsi: wajib(teks(o.deskripsi, { min: 10, maks: 2000, label: "Cerita modelnya" })),
      bahan: o.bahan ? wajib(teks(o.bahan, { maks: 200, label: "Bahan" })) : null,
      anggaran: o.anggaran
        ? wajib(satuDari(o.anggaran, Object.keys(ANGGARAN) as Anggaran[], "Kisaran anggaran"))
        : null,
      dibutuhkan,
    },
  };
}

function bacaData(form: FormData): Record<string, unknown> {
  try {
    return wajib(objek(JSON.parse(String(form.get("data")))));
  } catch {
    throw new GalatApi(400, "Data tidak valid");
  }
}

/** Permintaan desain custom: multipart berisi `data` (JSON) dan foto referensi. */
export const POST = rutePengguna(
  { gagal: "Gagal mengirim permintaan", batas: { aksi: "desain-custom", jumlah: 6, menit: 60 } },
  async ({ request, user }) => {
    const form = await bacaFormUnggahan(request);
    const o = bacaData(form);
    const { desain, jenis } = bacaDesain(o.desain);
    const jumlah = wajib(angka(o.jumlah, { min: 1, maks: 99, bulat: true, label: "Jumlah" }));
    const lampiran = await bacaLampiran(form);
    if (lampiran.length > 0 && !penyimpananBuktiSiap) {
      throw new GalatApi(503, "Unggah foto belum aktif. Kirim fotonya lewat WhatsApp.");
    }
    const hasil = await buatPesananDesain(
      user._id,
      { ...bacaDataPesanan(o), rencanaBayar: null, desain, kelompok: jenis.kelompok, jumlah },
      () => simpanLampiran(lampiran, "referensi"),
      user.role === "admin"
    );

    await notifikasiPesanan({
      orderId: hasil.orderId,
      peristiwa: "pesanan_dibuat",
      subjek: `Permintaan custom ${hasil.nomorPesanan} diterima`,
      isi: `Permintaan ${namaDesain(desain)} sudah kami terima dengan nomor ${hasil.nomorPesanan}. Kami pelajari desainnya, lalu mengabari harga dan target selesainya. Belum ada yang perlu dibayar.`,
    });
    await kabariPesananBaru(user, {
      ...hasil,
      isi: `Permintaan desain custom: ${namaDesain(desain)}, ${jumlah} potong, ${lampiran.length} foto referensi. Harganya perlu ditetapkan.`,
    });
    return NextResponse.json(hasil, { status: 201 });
  }
);
