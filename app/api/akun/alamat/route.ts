import { sanityServerClient } from "@/sanity/lib/server";
import { bacaJson, rutePengguna, wajib } from "@/lib/api";
import { alamat } from "@/lib/validation";

const opsi = {
  gagal: "Gagal menyimpan alamat",
  batas: { aksi: "ubah-alamat", jumlah: 20, menit: 60 },
};

/** Simpan alamat utama akun. Pesanan yang sudah dibuat tidak ikut berubah. */
export const PUT = rutePengguna(opsi, async ({ request, user }) => {
  const isi = wajib(alamat(await bacaJson(request)));
  await sanityServerClient.patch(user._id).set({ alamat: isi }).commit();
  return { alamat: isi };
});

export const DELETE = rutePengguna(opsi, async ({ user }) => {
  await sanityServerClient.patch(user._id).unset(["alamat"]).commit();
  return { ok: true };
});
