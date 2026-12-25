import "server-only";
import { sanityServerClient } from "@/sanity/lib/server";
import { PENGINGAT_JAM, alasanBatalOtomatis, jamBatas } from "@/lib/batas-tangani";
import { formatWaktu } from "@/lib/format";
import { idBatalOtomatis, rujuk } from "@/lib/kunci";
import { logger } from "@/lib/logger";
import { notifikasiAdmin, notifikasiPesanan } from "@/lib/notify";
import { sapuPembayaranKedaluwarsa } from "@/lib/payments";

type PesananLewat = {
  _id: string;
  _rev: string;
  nomorPesanan: string;
  tanggalPesan: string;
  batasTanganiAt: string;
  dibayar: number;
  bukti: number;
};

/**
 * Batalkan pesanan yang lewat batas tanpa tindakan admin.
 *
 * Aman dijalankan berkali-kali dan bersamaan: status diubah dengan
 * `ifRevisionId`, dan catatan riwayatnya ber-ID tetap. Bila admin menangani atau
 * pelanggan membayar di saat yang sama, hanya satu yang berhasil; sapuan yang
 * kalah melewati pesanan itu dan tidak mengirim email.
 *
 * Pesanan dengan QRIS atau GoPay yang sedang dibayar ditunda sampai pembayaran
 * itu selesai atau kedaluwarsa.
 */
export async function batalkanTakDitangani(orderId?: string): Promise<number> {
  const daftar = await sanityServerClient.fetch<PesananLewat[]>(
    `*[_type == "order" && status == "baru" && defined(batasTanganiAt) && batasTanganiAt <= $sekarang
      && !defined(ditanganiAt) && (!defined($orderId) || _id == $orderId)
      && count(*[_type == "payment" && order._ref == ^._id && statusVerifikasi == "pending"
        && metode in ["qris", "gopay"]]) == 0]
      | order(batasTanganiAt asc) [0...50] {
        _id, _rev, nomorPesanan, tanggalPesan, batasTanganiAt,
        "dibayar": coalesce(*[_type == "invoice" && order._ref == ^._id][0].jumlahDibayar, 0),
        "bukti": count(*[_type == "payment" && order._ref == ^._id && statusVerifikasi == "pending"])
      }`,
    { sekarang: new Date().toISOString(), orderId: orderId ?? null }
  );

  let jumlah = 0;
  for (const p of daftar) {
    const alasan =
      alasanBatalOtomatis(jamBatas(p), p.dibayar > 0) +
      (p.bukti > 0 ? " Bukti transfer yang sudah dikirim tetap kami periksa untuk pengembalian dana." : "");
    const sekarang = new Date().toISOString();
    const tx = sanityServerClient.transaction();
    tx.patch(p._id, (d) => d.ifRevisionId(p._rev).set({ status: "dibatalkan", dibatalkanOtomatisAt: sekarang }));
    tx.create({
      _id: idBatalOtomatis(p._id),
      _type: "statusHistory",
      order: rujuk(p._id),
      status: "dibatalkan",
      catatan: alasan,
      otomatis: true,
      changedAt: sekarang,
    });
    try {
      await tx.commit();
    } catch (galat) {
      // Biasanya konflik: pesanan baru saja ditangani, dibayar, atau disapu proses lain.
      logger.warn("Pembatalan otomatis dilewati", {
        orderId: p._id,
        pesan: galat instanceof Error ? galat.message : String(galat),
      });
      continue;
    }
    jumlah += 1;
    logger.info("Pesanan dibatalkan otomatis", { orderId: p._id, nomorPesanan: p.nomorPesanan });
    await notifikasiPesanan({
      orderId: p._id,
      peristiwa: "status_berubah",
      subjek: `Pesanan ${p.nomorPesanan} dibatalkan otomatis`,
      isi: `Pesanan ${p.nomorPesanan}: ${alasan} Mohon maaf. Kamu bisa memesan lagi kapan saja.`,
    });
  }
  return jumlah;
}

/**
 * Ingatkan admin sekali untuk tiap pesanan yang tenggatnya kurang dari 12 jam.
 * Pesanan ditandai dulu dengan `ifRevisionId`, jadi dua sapuan bersamaan tidak
 * mengirim dua email.
 */
export async function ingatkanAdmin(orderId?: string): Promise<number> {
  const sekarang = Date.now();
  const daftar = await sanityServerClient.fetch<
    { _id: string; _rev: string; nomorPesanan: string; namaPemesan: string; batasTanganiAt: string }[]
  >(
    `*[_type == "order" && status == "baru" && defined(batasTanganiAt) && batasTanganiAt > $sekarang
      && batasTanganiAt <= $batas && !defined(ditanganiAt) && !defined(pengingatAt)
      && (!defined($orderId) || _id == $orderId)]
      | order(batasTanganiAt asc) [0...50] { _id, _rev, nomorPesanan, namaPemesan, batasTanganiAt }`,
    {
      sekarang: new Date(sekarang).toISOString(),
      batas: new Date(sekarang + PENGINGAT_JAM * 3_600_000).toISOString(),
      orderId: orderId ?? null,
    }
  );
  let jumlah = 0;
  for (const p of daftar) {
    try {
      await sanityServerClient
        .patch(p._id)
        .ifRevisionId(p._rev)
        .set({ pengingatAt: new Date().toISOString() })
        .commit();
    } catch {
      // Baru saja ditangani, atau sudah diingatkan sapuan lain.
      continue;
    }
    jumlah += 1;
    await notifikasiAdmin({
      orderId: p._id,
      nomorPesanan: p.nomorPesanan,
      peristiwa: "admin_pengingat",
      subjek: `Segera tangani ${p.nomorPesanan}`,
      isi: `Pesanan ${p.nomorPesanan} atas nama ${p.namaPemesan} belum ditangani. Batasnya ${formatWaktu(p.batasTanganiAt)}, setelah itu pesanan dibatalkan otomatis.`,
    });
  }
  return jumlah;
}

/**
 * Terapkan semua batas waktu: pembayaran online dulu, lalu pesanan. Dipanggil cron
 * dan saat halaman pesanan dibuka, jadi status tetap benar walau cron hanya harian.
 */
export async function sapuBatasWaktu(orderId?: string) {
  const pembayaran = await sapuPembayaranKedaluwarsa(orderId);
  try {
    const pesanan = await batalkanTakDitangani(orderId);
    return { pembayaran, pesanan, pengingat: await ingatkanAdmin(orderId) };
  } catch (galat) {
    // Halaman tetap harus terbuka; sapuan berikutnya mencoba lagi.
    logger.error("Gagal menyapu pesanan yang lewat batas", {
      pesan: galat instanceof Error ? galat.message : String(galat),
    });
    return { pembayaran, pesanan: 0, pengingat: 0 };
  }
}
