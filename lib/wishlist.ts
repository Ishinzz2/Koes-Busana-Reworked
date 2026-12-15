import "server-only";
import { sanityServerClient } from "@/sanity/lib/server";
import { idWishlist } from "@/lib/kunci";

export async function ambilSlugWishlist(userId: string): Promise<string[]> {
  const slugs = await sanityServerClient.fetch<string[] | null>(
    `*[_type == "wishes" && _id == $id][0].slugs`,
    { id: idWishlist(userId) }
  );
  return slugs ?? [];
}
