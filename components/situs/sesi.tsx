"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { kirim } from "@/lib/klien";

export type SesiKlien = { nama: string; email: string; noWhatsapp: string; admin: boolean };

type Nilai = {
  /** undefined selama sesi masih dimuat. */
  user: SesiKlien | null | undefined;
  wishlist: string[];
  ubahWishlist: (slug: string, aktif: boolean) => Promise<void>;
  /** Jumlah model yang disimpan sejak halaman favorit terakhir dibuka. */
  favoritBaru: number;
};

const Konteks = createContext<Nilai>({
  user: undefined,
  wishlist: [],
  ubahWishlist: async () => {},
  favoritBaru: 0,
});

// Daftar model yang sudah dilihat di halaman favorit, per akun di perangkat ini.
const kunciDilihat = (email: string) => `koes-favorit-dilihat:${email}`;

function bacaDilihat(email: string): string[] | null {
  try {
    const isi = JSON.parse(localStorage.getItem(kunciDilihat(email)) ?? "null");
    return Array.isArray(isi) ? isi : null;
  } catch {
    return null;
  }
}

function simpanDilihat(email: string, slugs: string[]) {
  try {
    localStorage.setItem(kunciDilihat(email), JSON.stringify(slugs));
  } catch {
    // Penyimpanan diblokir (mode privat): indikator cukup berlaku selama sesi ini.
  }
}

export const useSesi = () => useContext(Konteks);

export function SesiProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SesiKlien | null>();
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [dilihat, setDilihat] = useState<string[]>([]);
  const pathname = usePathname();
  const diHalamanFavorit = pathname === "/wishlist";

  useEffect(() => {
    let batal = false;
    fetch("/api/sesi")
      .then((r) => (r.ok ? r.json() : { user: null, wishlist: [] }))
      .catch(() => ({ user: null, wishlist: [] }))
      .then((d: { user: SesiKlien | null; wishlist: string[] }) => {
        if (batal) return;
        setUser(d.user);
        setWishlist(d.wishlist);
        // Pertama kali di perangkat ini: yang sudah tersimpan tidak dianggap baru.
        if (d.user) {
          const lama = bacaDilihat(d.user.email) ?? d.wishlist;
          simpanDilihat(d.user.email, lama);
          setDilihat(lama);
        }
      });
    return () => {
      batal = true;
    };
  }, []);

  const ubahWishlist = useCallback(async (slug: string, aktif: boolean) => {
    const terapkan = (nyala: boolean) =>
      setWishlist((w) => (nyala ? [...w.filter((s) => s !== slug), slug] : w.filter((s) => s !== slug)));
    terapkan(aktif);
    try {
      await kirim("/api/wishlist", { slug, aktif }, "PUT");
    } catch (galat) {
      terapkan(!aktif);
      throw galat;
    }
  }, []);

  // Membuka halaman favorit menandai semua model tersimpan sebagai sudah dilihat,
  // termasuk yang disimpan dari halaman itu sendiri.
  // Disesuaikan saat render (bukan di effect) agar titik langsung hilang tanpa
  // render tambahan; penyimpanan ke perangkat dilakukan di effect.
  const semuaDilihat = wishlist.every((s) => dilihat.includes(s));
  if (diHalamanFavorit && user && !semuaDilihat) setDilihat(wishlist);

  useEffect(() => {
    if (diHalamanFavorit && user) simpanDilihat(user.email, wishlist);
  }, [diHalamanFavorit, user, wishlist]);

  const favoritBaru = wishlist.filter((s) => !dilihat.includes(s)).length;

  return <Konteks value={{ user, wishlist, ubahWishlist, favoritBaru }}>{children}</Konteks>;
}
