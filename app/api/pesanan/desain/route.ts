import { NextResponse } from "next/server";
import { GalatApi, rutePengguna, wajib } from "@/lib/api";
import { bacaDataPesanan } from "@/lib/baca-pesanan";
import { penyimpananBuktiSiap } from "@/lib/berkas";
import {
  ANGGARAN,
  MAKS_POTONG_CUSTOM,
  namaDesain,
  type Anggaran,
  type DesainCustom,
  type RincianUkuran,
} from "@/lib/desain";
import { tanggalWib } from "@/lib/format";
import { PEMAKAI, jenisDariSlug } from "@/lib/jenis";
import { bacaFormUnggahan, bacaLampiran, simpanLampiran } from "@/lib/lampiran";
import { kabariPesananBaru, notifikasiPesanan } from "@/lib/notify";
import { buatPesananDesain } from "@/lib/pesanan-tulis";
import { LABEL_DASAR } from "@/lib/ukuran";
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

/** Jumlah per ukuran S sampai XXL; tiap ukuran paling banyak sekali. */
function bacaRincian(nilai: unknown): RincianUkuran[] {
  if (!Array.isArray(nilai) || nilai.length === 0 || nilai.length > LABEL_DASAR.length) {
    throw new GalatApi(400, "Isi jumlah untuk minimal satu ukuran");
  }
  const rincian = nilai.map((mentah) => {
    const o = wajib(objek(mentah));
    return {
      ukuran: wajib(satuDari(o.ukuran, LABEL_DASAR, "Ukuran")),
      jumlah: wajib(angka(o.jumlah, { min: 1, maks: MAKS_POTONG_CUSTOM, bulat: true, label: "Jumlah" })),
    };
  });
  if (new Set(rincian.map((r) => r.ukuran)).size !== rincian.length) {
    throw new GalatApi(400, "Ada ukuran yang ditulis dua kali");
  }
  return rincian;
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
    const data = bacaDataPesanan(o);
    if (data.caraUkur === "standar" && jenis.slug !== "seragam") {
      throw new GalatApi(400, "Ukuran S sampai XXL hanya untuk pesanan seragam");
    }
    const rincian = data.caraUkur === "standar" ? bacaRincian(o.rincian) : undefined;
    const jumlah = wajib(
      angka(rincian ? rincian.reduce((n, r) => n + r.jumlah, 0) : o.jumlah, {
        min: 1,
        maks: MAKS_POTONG_CUSTOM,
        bulat: true,
        label: "Jumlah potong",
      })
    );
    const lampiran = await bacaLampiran(form);
    if (lampiran.length > 0 && !penyimpananBuktiSiap) {
      throw new GalatApi(503, "Unggah foto belum aktif. Kirim fotonya lewat WhatsApp.");
    }
    const hasil = await buatPesananDesain(
      user._id,
      { ...data, rencanaBayar: null, desain, kelompok: jenis.kelompok, jumlah, rincian },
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
