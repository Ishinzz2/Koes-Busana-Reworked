import "server-only";
import { redirect } from "next/navigation";
import { getSessionUser, type UserSesi } from "@/lib/auth";

/** Guard halaman akun. Setelah masuk, pengguna kembali ke alamat semula. */
export async function wajibMasuk(lanjut: string): Promise<UserSesi> {
  const user = await getSessionUser();
  if (!user) redirect(`/masuk?lanjut=${encodeURIComponent(lanjut)}`);
  return user;
}

/**
 * Guard halaman admin. Dipanggil di SETIAP page admin sebelum mengambil data,
 * bukan hanya di layout: layout dan page dirender paralel, jadi guard di layout
 * saja masih bisa mengirim data page ke browser sesi non-admin.
 */
export async function wajibAdmin(): Promise<UserSesi> {
  const user = await getSessionUser();
  if (!user) redirect("/masuk?lanjut=/admin");
  if (user.role !== "admin") redirect("/akun");
  return user;
}
