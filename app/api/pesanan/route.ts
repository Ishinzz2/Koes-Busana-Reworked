import { NextResponse } from "next/server";
import { GalatApi, bacaJson, rutePengguna, wajib } from "@/lib/api";
import { notifikasiAdmin, notifikasiPesanan } from "@/lib/notify";
import { batasTanganiDari } from "@/lib/batas-tangani";
import { ambilPengaturan } from "@/lib/pengaturan-server";
import { buatPesanan, type ItemMasukan, type MasukanPesanan } from "@/lib/pesanan-tulis";
import type { RencanaBayar } from "@/lib/tipe";
import { formatWaktu, tanggalWib } from "@/lib/format";
import { CARA_UKUR, galatJadwalUkur, type JadwalUkur } from "@/lib/ukuran";
import { alamat, angka, nomorWa, objek, satuDari, teks, ukuranBadan } from "@/lib/validation";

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
    const masukan: MasukanPesanan = {
      items: bacaItem(o.items),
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
    const hasil = await buatPesanan(user._id, masukan, user.role === "admin");

    await notifikasiPesanan({
      orderId: hasil.orderId,
      peristiwa: "pesanan_dibuat",
      subjek: `Pesanan ${hasil.nomorPesanan} diterima`,
      isi: hasil.siapBayar
        ? `Pesanan ${hasil.nomorPesanan} sudah kami terima. Selesaikan DP atau pelunasan dari halaman pesanan agar jahitan bisa dimulai.`
        : `Pesanan ${hasil.nomorPesanan} sudah kami terima. Kami akan menetapkan harga model konsultasi dan target selesai, lalu mengabari Anda.`,
    });
    // Admin yang membuat pesanan sendiri tidak perlu dikabari.
    if (user.role !== "admin") {
      const potong = masukan.items.reduce((n, i) => n + i.jumlah, 0);
      const { batasTanganiJam } = await ambilPengaturan();
      const batas = formatWaktu(batasTanganiDari(new Date().toISOString(), batasTanganiJam));
      await notifikasiAdmin({
        orderId: hasil.orderId,
        nomorPesanan: hasil.nomorPesanan,
        peristiwa: "admin_pesanan_baru",
        subjek: `Pesanan baru ${hasil.nomorPesanan}`,
        isi:
          `${masukan.namaPemesan} memesan ${potong} potong busana. ` +
          (hasil.siapBayar ? "Harga mengikuti katalog. " : "Ada model konsultasi, jadi harganya perlu ditetapkan. ") +
          `Tangani sebelum ${batas}.`,
      });
    }
    return NextResponse.json(hasil, { status: 201 });
  }
);
