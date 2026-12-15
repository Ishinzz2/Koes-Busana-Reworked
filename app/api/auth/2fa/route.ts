import { toDataURL } from "qrcode";
import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi, bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { buatSecretTotp, otpauthUrl, verifikasiTotp } from "@/lib/totp";
import { satuDari } from "@/lib/validation";

/**
 * Verifikasi dua langkah untuk admin.
 *   mulai    : buat rahasia sementara dan kode QR
 *   aktifkan : simpan setelah kode pertama terbukti cocok
 *   matikan  : butuh kode yang masih berlaku
 */
export const POST = ruteAdmin(
  { gagal: "Gagal mengatur verifikasi dua langkah", batas: { aksi: "2fa", jumlah: 15, menit: 15 } },
  async ({ request, user }) => {
    const o = await bacaJson(request);
    const aksi = wajib(satuDari(o.aksi, ["mulai", "aktifkan", "matikan"] as const, "Aksi"));

    if (aksi === "mulai") {
      if (user.twoFactorEnabled) throw new GalatApi(409, "Verifikasi dua langkah sudah aktif");
      const rahasia = buatSecretTotp();
      await sanityServerClient.patch(user._id).set({ totpSecretSementara: rahasia }).commit();
      const qr = await toDataURL(otpauthUrl({ secret: rahasia, akun: user.email }), {
        margin: 1,
        width: 220,
      });
      return { rahasia, qr };
    }

    const akun = await sanityServerClient.fetch<{
      totpSecret?: string;
      totpSecretSementara?: string;
    } | null>(`*[_type == "user" && _id == $id][0]{totpSecret, totpSecretSementara}`, {
      id: user._id,
    });
    const rahasia = aksi === "aktifkan" ? akun?.totpSecretSementara : akun?.totpSecret;
    if (!rahasia) throw new GalatApi(409, "Muat ulang halaman lalu mulai lagi");
    if (!verifikasiTotp(rahasia, o.kode)) {
      throw new GalatApi(400, "Kode tidak cocok. Pastikan jam ponsel sudah benar.");
    }

    const patch = sanityServerClient.patch(user._id);
    if (aksi === "aktifkan") {
      await patch
        .set({ totpSecret: rahasia, twoFactorEnabled: true })
        .unset(["totpSecretSementara"])
        .commit();
    } else {
      await patch.set({ twoFactorEnabled: false }).unset(["totpSecret"]).commit();
    }
    return { aktif: aksi === "aktifkan" };
  }
);
