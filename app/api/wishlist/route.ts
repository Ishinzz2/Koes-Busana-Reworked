import { sanityServerClient } from "@/sanity/lib/server";
import { bacaJson, rutePengguna, wajib } from "@/lib/api";
import { idWishlist, rujuk } from "@/lib/kunci";
import { teks } from "@/lib/validation";
import { ambilSlugWishlist } from "@/lib/wishlist";

export const PUT = rutePengguna(
  { gagal: "Gagal menyimpan wishlist", batas: { aksi: "wishlist", jumlah: 60, menit: 1 } },
  async ({ request, user }) => {
    const o = await bacaJson(request);
    const slug = wajib(teks(o.slug, { min: 1, maks: 120, label: "Produk" }));
    const id = idWishlist(user._id);
    await sanityServerClient.createIfNotExists({
      _id: id,
      _type: "wishes",
      user: rujuk(user._id),
      slugs: [],
    });
    const sekarang = new Set(await ambilSlugWishlist(user._id));
    if (o.aktif === true) sekarang.add(slug);
    else sekarang.delete(slug);
    const slugs = [...sekarang].slice(-200);
    await sanityServerClient.patch(id).set({ slugs }).commit();
    return { slugs };
  }
);
