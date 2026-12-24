import { GalatApi, wajib } from "@/lib/api";
import { tanggalWib } from "@/lib/format";
import type { DataPesanan } from "@/lib/pesanan-tulis";
import type { RencanaBayar } from "@/lib/tipe";
import { CARA_UKUR, galatJadwalUkur, type JadwalUkur } from "@/lib/ukuran";
import { alamat, nomorWa, objek, satuDari, teks, ukuranBadan } from "@/lib/validation";

function bacaRencana(nilai: unknown): RencanaBayar | null {
  if (nilai === null || nilai === undefined) return null;
  const o = wajib(objek(nilai));
  return {
    metode: wajib(satuDari(o.metode, ["qris", "transfer", "butik"] as const, "Cara bayar")),
    skema: wajib(satuDari(o.skema, ["dp", "penuh"] as const, "Skema pembayaran")),
  };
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

/** Data pemesan, pengantaran, dan ukuran; sama untuk pesanan katalog dan desain custom. */
export function bacaDataPesanan(o: Record<string, unknown>): DataPesanan {
  const pengambilan = wajib(satuDari(o.pengambilan, ["ambil", "kirim"] as const, "Pengambilan"));
  const caraUkur = wajib(satuDari(o.caraUkur, CARA_UKUR, "Cara menentukan ukuran"));
  const ukuran = caraUkur === "badan" ? wajib(ukuranBadan(o.ukuranBadan)) : [];
  if (caraUkur === "badan" && ukuran.length === 0) {
    throw new GalatApi(400, "Isi ukuran badan, atau pilih diukur di tempat jahit");
  }
  return {
    namaPemesan: wajib(teks(o.namaPemesan, { min: 2, maks: 80, label: "Nama lengkap" })),
    noWhatsapp: wajib(nomorWa(o.noWhatsapp)),
    pengambilan,
    alamatKirim: pengambilan === "kirim" ? wajib(alamat(o.alamatKirim)) : null,
    alamatPenagihan: o.alamatPenagihan ? wajib(alamat(o.alamatPenagihan)) : null,
    rencanaBayar: bacaRencana(o.rencanaBayar),
    catatan: o.catatan ? wajib(teks(o.catatan, { maks: 1000, label: "Catatan" })) : null,
    caraUkur,
    ukuranBadan: ukuran,
    jadwalUkur: caraUkur === "ditempat" ? bacaJadwal(o.jadwalUkur) : null,
  };
}
