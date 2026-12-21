import { NextResponse } from "next/server";
import { sanityServerClient } from "@/sanity/lib/server";
import { GalatApi, ruteAdmin } from "@/lib/api";

/** Hapus pengeluaran yang salah catat. */
export const DELETE = ruteAdmin<{ expenseId: string }>(
  { gagal: "Gagal menghapus pengeluaran" },
  async ({ params }) => {
    const ada = await sanityServerClient.fetch<string | null>(
      `*[_type == "expense" && _id == $id][0]._id`,
      { id: params.expenseId }
    );
    if (!ada) throw new GalatApi(404, "Pengeluaran tidak ditemukan");
    await sanityServerClient.transaction().delete(params.expenseId).commit();
    return NextResponse.json({ ok: true });
  }
);
