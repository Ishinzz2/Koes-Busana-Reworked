import "server-only";
import { after } from "next/server";
import { sanityServerClient } from "@/sanity/lib/server";
import { batasTanganiDari } from "@/lib/batas-tangani";
import { formatWaktu } from "@/lib/format";
import { logger } from "@/lib/logger";
import { antreNotifikasi, emailProviderSiap, type PeristiwaNotifikasi } from "@/lib/outbox";
import { prosesOutbox } from "@/lib/outbox-kirim";
import { ambilPengaturan } from "@/lib/pengaturan-server";
import { siteUrl } from "@/lib/site";

/**
 * Email ke pemilik pesanan. Pesan ditulis ke outbox lebih dulu lalu dikirim
 * setelah respons selesai, jadi gangguan email tidak menggagalkan transaksi.
 *
 * WhatsApp tidak dikirim otomatis karena butuh WhatsApp Business API; admin
 * mengirimnya lewat tombol berisi pesan siap pakai di halaman pesanan.
 */
export async function notifikasiPesanan(input: {
  orderId: string;
  peristiwa: PeristiwaNotifikasi;
  subjek: string;
  isi: string;
}): Promise<void> {
  try {
    const pesanan = await sanityServerClient.fetch<{ email: string | null; nomor: string } | null>(
      `*[_type == "order" && _id == $id][0]{ "email": user->email, "nomor": nomorPesanan }`,
      { id: input.orderId }
    );
    if (!pesanan?.email) return;
    const isi = `${input.isi}\n\nBuka pesanan: ${siteUrl}/pesanan-saya/${pesanan.nomor}`;
    await antreNotifikasi({ kanal: "email", tujuan: pesanan.email, ...input, isi });
    if (emailProviderSiap()) after(prosesOutbox);
  } catch (galat) {
    logger.warn("Gagal mengantre notifikasi pesanan", {
      peristiwa: input.peristiwa,
      pesan: galat instanceof Error ? galat.message : String(galat),
    });
  }
}

/**
 * Email untuk admin: ke alamat di pengaturan toko, atau semua akun admin bila
 * alamatnya kosong. Tidak pernah menggagalkan pesanan pelanggan.
 */
export async function notifikasiAdmin(input: {
  orderId: string;
  nomorPesanan: string;
  peristiwa: PeristiwaNotifikasi;
  subjek: string;
  isi: string;
}): Promise<void> {
  const { nomorPesanan, isi, ...sisa } = input;
  try {
    const { emailAdmin } = await ambilPengaturan();
    const tujuan = emailAdmin.length
      ? emailAdmin
      : await sanityServerClient.fetch<string[]>(`*[_type == "user" && role == "admin" && defined(email)][0...5].email`);
    if (tujuan.length === 0) return;
    const lengkap = `${isi}\n\nBuka pesanan: ${siteUrl}/admin/pesanan/${nomorPesanan}`;
    for (const t of tujuan) await antreNotifikasi({ kanal: "email", tujuan: t, ...sisa, isi: lengkap });
    if (emailProviderSiap()) after(prosesOutbox);
  } catch (galat) {
    logger.warn("Gagal mengantre notifikasi admin", {
      peristiwa: input.peristiwa,
      pesan: galat instanceof Error ? galat.message : String(galat),
    });
  }
}

/** Kabar pesanan baru untuk admin. Dilewati bila admin sendiri yang membuatnya. */
export async function kabariPesananBaru(
  user: { role?: string },
  p: { orderId: string; nomorPesanan: string; isi: string }
): Promise<void> {
  if (user.role === "admin") return;
  const { batasTanganiJam } = await ambilPengaturan();
  const batas = formatWaktu(batasTanganiDari(new Date().toISOString(), batasTanganiJam));
  await notifikasiAdmin({
    orderId: p.orderId,
    nomorPesanan: p.nomorPesanan,
    peristiwa: "admin_pesanan_baru",
    subjek: `Pesanan baru ${p.nomorPesanan}`,
    isi: `${p.isi} Tangani sebelum ${batas}.`,
  });
}
