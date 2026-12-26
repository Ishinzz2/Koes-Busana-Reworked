import { revalidatePath } from "next/cache";
import { rutePublik } from "@/lib/api";
import { katalogBerubah } from "@/lib/katalog-segar";

/**
 * Dipanggil Studio setelah Publish, supaya situs tidak menunggu cache habis. Login Sanity
 * terpisah dari akun situs, jadi route ini publik: tidak menerima data, dibatasi lajunya,
 * dan hanya bekerja bila katalog memang berubah.
 */
export const POST = rutePublik(
  { gagal: "Gagal menyegarkan katalog", batas: { aksi: "segarkan-katalog", jumlah: 60, menit: 10 } },
  async () => {
    const berubah = await katalogBerubah();
    if (berubah) revalidatePath("/", "layout");
    return { berubah };
  }
);
