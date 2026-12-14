import { NextResponse } from "next/server";
import { idPrivat } from "@/sanity/lib/privat";
import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi, rutePengguna } from "@/lib/api";
import { rujuk } from "@/lib/kunci";
import { ambilProfilUkuran, bacaProfilUkuran } from "@/lib/profil-ukuran";

export const POST = rutePengguna(
  { gagal: "Gagal menyimpan profil ukuran", batas: { aksi: "profil-ukuran", jumlah: 30, menit: 60 } },
  async ({ request, user }) => {
    const profil = await bacaProfilUkuran(request);
    if ((await ambilProfilUkuran(user._id)).length >= 20) {
      throw new GalatApi(409, "Maksimal 20 profil ukuran per akun");
    }
    const _id = idPrivat("sizeProfile");
    await sanityServerClient.create({
      _id,
      _type: "sizeProfile",
      user: rujuk(user._id),
      ...profil,
    });
    return NextResponse.json({ _id }, { status: 201 });
  }
);
