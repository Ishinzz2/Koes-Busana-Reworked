import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi, rutePengguna } from "@/lib/api";
import { bacaBukti } from "@/lib/berkas";

/** Tampilkan foto lampiran revisi, hanya untuk pemilik pesanan dan admin. */
export const GET = rutePengguna<{ revisionId: string; urutan: string }>(
  { gagal: "Gagal membuka foto revisi" },
  async ({ params, user }) => {
    const urutan = Number(params.urutan);
    const r = Number.isInteger(urutan) && urutan >= 0
      ? await sanityServerClient.fetch<{ userId: string; kunci: string | null } | null>(
          `*[_type == "revision" && _id == $id][0]{ "userId": order->user._ref, "kunci": lampiran[$urutan].kunci }`,
          { id: params.revisionId, urutan }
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
