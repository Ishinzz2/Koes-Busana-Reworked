import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { ambilSlugWishlist } from "@/lib/wishlist";

/**
 * Data sesi untuk header dan ikon wishlist. Dipisah dari halaman agar halaman
 * publik tetap bisa disajikan statis dan cepat.
 */
export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json(
    user
      ? {
          user: {
            nama: user.name,
            email: user.email,
            noWhatsapp: user.noWhatsapp ?? "",
            admin: user.role === "admin",
          },
          wishlist: await ambilSlugWishlist(user._id),
        }
      : { user: null, wishlist: [] },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
