import { cookies } from "next/headers";
import { toDataURL } from "qrcode";
import { buatToken, cabutSemuaSesi, cookieName, cookieOptions, umurSesi } from "@/lib/auth";
import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi, bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { buatSecretTotp, langkahTotp, otpauthUrl } from "@/lib/totp";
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
      totpLangkah?: number | null;
    } | null>(`*[_type == "user" && _id == $id][0]{totpSecret, totpSecretSementara, totpLangkah}`, {
      id: user._id,
    });
    const rahasia = aksi === "aktifkan" ? akun?.totpSecretSementara : akun?.totpSecret;
    if (!rahasia) throw new GalatApi(409, "Muat ulang halaman lalu mulai lagi");
    const langkah = langkahTotp(rahasia, o.kode);
    if (langkah === null || (aksi === "matikan" && langkah <= (akun?.totpLangkah ?? 0))) {
      throw new GalatApi(400, "Kode tidak cocok atau sudah dipakai. Tunggu kode berikutnya dan pastikan jam ponsel benar.");
    }

    const patch = sanityServerClient.patch(user._id);
    if (aksi === "aktifkan") {
      await patch
        .set({ totpSecret: rahasia, twoFactorEnabled: true, totpLangkah: langkah })
        .unset(["totpSecretSementara"])
        .commit();
      // Perangkat lain yang masuk sebelum 2FA aktif harus masuk ulang; yang ini tetap masuk.
      const versi = await cabutSemuaSesi(user._id);
      const umur = umurSesi(user.role, true);
      (await cookies()).set(cookieName, buatToken(user._id, versi, umur), { ...cookieOptions, maxAge: umur });
    } else {
      await patch.set({ twoFactorEnabled: false, totpLangkah: langkah }).unset(["totpSecret"]).commit();
    }
    return { aktif: aksi === "aktifkan" };
  }
);
