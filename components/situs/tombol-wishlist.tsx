"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { cn } from "@/lib/cn";
import { useSesi } from "./sesi";

export function TombolWishlist({
  slug,
  nama,
  bentuk = "bulat",
}: {
  slug: string;
  nama: string;
  bentuk?: "bulat" | "kotak";
}) {
  const { user, wishlist, ubahWishlist } = useSesi();
  const router = useRouter();
  const pathname = usePathname();
  const [galat, setGalat] = useState(false);
  const aktif = wishlist.includes(slug);

  async function klik() {
    if (user === undefined) return;
    if (!user) {
      router.push(`/masuk?lanjut=${encodeURIComponent(pathname)}`);
      return;
    }
    setGalat(false);
    try {
      await ubahWishlist(slug, !aktif);
      if (pathname === "/wishlist") router.refresh();
    } catch {
      setGalat(true);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={klik}
        aria-pressed={aktif}
        aria-label={`Simpan ${nama} ke wishlist`}
        className={cn(
          "grid size-11 shrink-0 place-items-center transition-all duration-200 active:scale-95",
          bentuk === "bulat"
            ? "rounded-full bg-paper/95 hover:bg-white"
            : "rounded-tombol border border-line-strong bg-panel hover:border-ink"
        )}
      >
        <Heart
          aria-hidden
          strokeWidth={1.6}
          className={cn("size-5 transition-colors duration-200", aktif && "animasi-hati fill-clay text-clay")}
        />
      </button>
      {galat && (
        <span role="alert" className="sr-only">
          Wishlist gagal disimpan. Coba lagi.
        </span>
      )}
    </>
  );
}
