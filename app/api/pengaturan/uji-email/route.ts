import { GalatApi, ruteAdmin } from "@/lib/api";
import { formatWaktu } from "@/lib/format";
import { kirimEmailLangsung } from "@/lib/mailer";
import { prosesOutbox } from "@/lib/outbox-kirim";
import { siteUrl } from "@/lib/site";

/** Kirim email uji ke admin yang sedang masuk, lalu kirim yang masih menunggu. */
export const POST = ruteAdmin(
  { gagal: "Gagal mengirim email uji", batas: { aksi: "uji-email", jumlah: 5, menit: 60 } },
  async ({ user }) => {
    const hasil = await kirimEmailLangsung({
      ke: user.email,
      subjek: "Email uji Koes Busana",
      teks: `Email dari website berfungsi. Dikirim ${formatWaktu(new Date().toISOString())}.\n\nBuka panel admin: ${siteUrl}/admin`,
    });
    if (!hasil.ok) throw new GalatApi(502, hasil.alasan);
    await prosesOutbox();
    return { tujuan: user.email };
  }
);
