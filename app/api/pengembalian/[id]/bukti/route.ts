import { GalatApi, rutePengguna } from "@/lib/api";
import { bacaBukti } from "@/lib/berkas";
import { sanityServerClient } from "@/sanity/lib/server";

/** Foto bukti pengembalian dana, hanya untuk pemilik pesanan dan admin. */
export const GET = rutePengguna<{ id: string }>(
  { gagal: "Gagal membuka bukti pengembalian" },
  async ({ params, user }) => {
    const p = await sanityServerClient.fetch<{ buktiKunci?: string | null; userId?: string } | null>(
      `*[_type == "pengembalian" && _id == $id][0]{ buktiKunci, "userId": order->user._ref }`,
      { id: params.id }
    );
    const boleh = p && (user.role === "admin" || p.userId === user._id);
    const berkas = boleh && p.buktiKunci ? await bacaBukti(p.buktiKunci) : null;
    if (!berkas) throw new GalatApi(404, "Bukti pengembalian tidak ditemukan");
    return new Response(berkas.isi, {
      headers: {
        "Content-Type": berkas.mime,
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
      },
    });
  }
);
