import { sanityServerClient } from "@/sanity/lib/server";
import { bacaJson, rutePengguna, wajib } from "@/lib/api";
import { nomorWa, teks } from "@/lib/validation";

/** Ubah nama dan nomor WhatsApp. Email tidak diubah di sini karena menjadi identitas akun. */
export const PATCH = rutePengguna(
  { gagal: "Gagal menyimpan profil", batas: { aksi: "ubah-profil", jumlah: 20, menit: 60 } },
  async ({ request, user }) => {
    const o = await bacaJson(request);
    const name = wajib(teks(o.name, { min: 2, maks: 80, label: "Nama lengkap" }));
    const noWhatsapp = wajib(nomorWa(o.noWhatsapp));
    await sanityServerClient.patch(user._id).set({ name, noWhatsapp }).commit();
    return { name, noWhatsapp };
  }
);
