import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi, rutePengguna } from "@/lib/api";
import { bacaBukti } from "@/lib/berkas";

/** Foto referensi desain custom, hanya untuk pemilik pesanan dan admin. */
export const GET = rutePengguna<{ orderId: string; urutan: string }>(
  { gagal: "Gagal membuka foto referensi" },
  async ({ params, user }) => {
    const urutan = Number(params.urutan);
    const r = Number.isInteger(urutan) && urutan >= 0
      ? await sanityServerClient.fetch<{ userId: string; kunci: string | null } | null>(
          `*[_type == "order" && _id == $id][0]{ "userId": user._ref, "kunci": desain.referensi[$urutan].kunci }`,
          { id: params.orderId, urutan }
        )
      : null;
    const boleh = r && (user.role === "admin" || r.userId === user._id);
    const berkas = boleh && r.kunci ? await bacaBukti(r.kunci) : null;
    if (!berkas) throw new GalatApi(404, "Foto tidak ditemukan");
    return new Response(berkas.isi, {
      headers: {
        "Content-Type": berkas.mime,
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
      },
    });
  }
);
