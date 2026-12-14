import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi, rutePengguna } from "@/lib/api";
import { bacaProfilUkuran } from "@/lib/profil-ukuran";

type P = { profileId: string };

async function pastikanMilik(id: string, userId: string) {
  const milik = await sanityServerClient.fetch<string | null>(
    `*[_type == "sizeProfile" && _id == $id && user._ref == $userId][0]._id`,
    { id, userId }
  );
  if (!milik) throw new GalatApi(404, "Profil ukuran tidak ditemukan");
}

export const PUT = rutePengguna<P>(
  { gagal: "Gagal menyimpan profil ukuran" },
  async ({ request, params, user }) => {
    await pastikanMilik(params.profileId, user._id);
    await sanityServerClient
      .patch(params.profileId)
      .set(await bacaProfilUkuran(request))
      .commit();
    return { ok: true };
  }
);

export const DELETE = rutePengguna<P>(
  { gagal: "Gagal menghapus profil ukuran" },
  async ({ params, user }) => {
    await pastikanMilik(params.profileId, user._id);
    await sanityServerClient.transaction().delete(params.profileId).commit();
    return { ok: true };
  }
);
