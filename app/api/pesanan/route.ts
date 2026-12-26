import { NextResponse } from "next/server";
import { GalatApi, bacaJson, rutePengguna, wajib } from "@/lib/api";
import { bacaDataPesanan } from "@/lib/baca-pesanan";
import { kabariPesananBaru, notifikasiPesanan } from "@/lib/notify";
import { buatPesanan, type ItemMasukan, type MasukanPesanan } from "@/lib/pesanan-tulis";
import { angka, objek, teks } from "@/lib/validation";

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
      warna: o.warna ? wajib(teks(o.warna, { maks: 40, label: "Warna" })) : null,
    };
  });
}

export const POST = rutePengguna(
  { gagal: "Gagal menyimpan pesanan", batas: { aksi: "buat-pesanan", jumlah: 10, menit: 10 } },
  async ({ request, user }) => {
    const o = await bacaJson(request);
    const masukan: MasukanPesanan = { ...bacaDataPesanan(o), items: bacaItem(o.items) };
    const hasil = await buatPesanan(user._id, masukan, user.role === "admin");

    await notifikasiPesanan({
      orderId: hasil.orderId,
      peristiwa: "pesanan_dibuat",
      subjek: `Pesanan ${hasil.nomorPesanan} diterima`,
      isi: hasil.siapBayar
        ? `Pesanan ${hasil.nomorPesanan} sudah kami terima. Selesaikan DP atau pelunasan dari halaman pesanan agar jahitan bisa dimulai.`
        : `Pesanan ${hasil.nomorPesanan} sudah kami terima. Kami akan menetapkan harga model konsultasi dan target selesai, lalu mengabari Anda.`,
    });
    const potong = masukan.items.reduce((n, i) => n + i.jumlah, 0);
    await kabariPesananBaru(user, {
      ...hasil,
      isi:
        `${masukan.namaPemesan} memesan ${potong} potong busana. ` +
        (hasil.siapBayar ? "Harga mengikuti katalog." : "Ada model konsultasi, jadi harganya perlu ditetapkan."),
    });
    return NextResponse.json(hasil, { status: 201 });
  }
);
