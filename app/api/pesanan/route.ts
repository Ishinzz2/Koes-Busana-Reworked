import { NextResponse } from "next/server";
import { GalatApi, bacaJson, rutePengguna, wajib } from "@/lib/api";
import { notifikasiPesanan } from "@/lib/notify";
import { buatPesanan, type ItemMasukan } from "@/lib/pesanan-tulis";
import type { Alamat } from "@/lib/tipe";
import { tanggalWib } from "@/lib/format";
import { CARA_UKUR, galatJadwalUkur, type JadwalUkur } from "@/lib/ukuran";
import { angka, nomorWa, objek, satuDari, teks, ukuranBadan } from "@/lib/validation";

function bacaItem(nilai: unknown): ItemMasukan[] {
  if (!Array.isArray(nilai) || nilai.length === 0 || nilai.length > 20) {
    throw new GalatApi(400, "Pilih 1 sampai 20 produk");
  }
  return nilai.map((mentah) => {
    const o = wajib(objek(mentah));
    return {
      productId: wajib(teks(o.productId, { min: 1, maks: 120, label: "Produk" })),
      jumlah: wajib(angka(o.jumlah, { min: 1, maks: 99, bulat: true, label: "Jumlah" })),
      ukuran: o.ukuran ? wajib(teks(o.ukuran, { maks: 20, label: "Ukuran" })) : null,
    };
  });
}

function bacaAlamat(nilai: unknown): Alamat {
  const o = wajib(objek(nilai));
  const isi = (kunci: keyof Alamat, label: string, min = 2, maks = 80) =>
    wajib(teks(o[kunci], { min, maks, label }));
  const alamat = {
    jalan: isi("jalan", "Jalan dan nomor rumah", 5, 200),
    kecamatan: isi("kecamatan", "Kecamatan"),
    kota: isi("kota", "Kota atau kabupaten"),
    provinsi: isi("provinsi", "Provinsi"),
    kodePos: isi("kodePos", "Kode pos", 5, 5),
  };
  if (!/^\d{5}$/.test(alamat.kodePos)) throw new GalatApi(400, "Kode pos harus 5 angka");
  return alamat;
}

function bacaJadwal(nilai: unknown): JadwalUkur {
  const o = wajib(objek(nilai));
  const jadwal = {
    tanggal: wajib(teks(o.tanggal, { maks: 10, label: "Tanggal pengukuran" })),
    jam: wajib(teks(o.jam, { maks: 5, label: "Jam pengukuran" })),
  };
  const salah = galatJadwalUkur(jadwal, tanggalWib());
  if (salah) throw new GalatApi(400, salah);
  return jadwal;
}

export const POST = rutePengguna(
  { gagal: "Gagal menyimpan pesanan", batas: { aksi: "buat-pesanan", jumlah: 10, menit: 10 } },
  async ({ request, user }) => {
    const o = await bacaJson(request);
    const pengambilan = wajib(satuDari(o.pengambilan, ["ambil", "kirim"] as const, "Pengambilan"));
    const caraUkur = wajib(satuDari(o.caraUkur, CARA_UKUR, "Cara menentukan ukuran"));
    const ukuran = caraUkur === "badan" ? wajib(ukuranBadan(o.ukuranBadan)) : [];
    if (caraUkur === "badan" && ukuran.length === 0) {
      throw new GalatApi(400, "Isi ukuran badan, atau pilih diukur di tempat jahit");
    }
    const hasil = await buatPesanan(user._id, {
      items: bacaItem(o.items),
      namaPemesan: wajib(teks(o.namaPemesan, { min: 2, maks: 80, label: "Nama lengkap" })),
      noWhatsapp: wajib(nomorWa(o.noWhatsapp)),
      pengambilan,
      alamatKirim: pengambilan === "kirim" ? bacaAlamat(o.alamatKirim) : null,
      catatan: o.catatan ? wajib(teks(o.catatan, { maks: 1000, label: "Catatan" })) : null,
      caraUkur,
      ukuranBadan: ukuran,
      jadwalUkur: caraUkur === "ditempat" ? bacaJadwal(o.jadwalUkur) : null,
    });

    await notifikasiPesanan({
      orderId: hasil.orderId,
      peristiwa: "pesanan_dibuat",
      subjek: `Pesanan ${hasil.nomorPesanan} diterima`,
      isi: `Pesanan ${hasil.nomorPesanan} sudah kami terima. Kami akan menetapkan harga final dan target selesai, lalu mengabari Anda untuk pembayaran DP.`,
    });
    return NextResponse.json({ nomorPesanan: hasil.nomorPesanan }, { status: 201 });
  }
);
