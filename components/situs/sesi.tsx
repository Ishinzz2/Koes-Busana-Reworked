"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { kirim } from "@/lib/klien";

export type SesiKlien = { nama: string; email: string; noWhatsapp: string; admin: boolean };

type Nilai = {
  /** undefined selama sesi masih dimuat. */
  user: SesiKlien | null | undefined;
  wishlist: string[];
  ubahWishlist: (slug: string, aktif: boolean) => Promise<void>;
};

const Konteks = createContext<Nilai>({
  user: undefined,
  wishlist: [],
  ubahWishlist: async () => {},
});

export const useSesi = () => useContext(Konteks);

export function SesiProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SesiKlien | null>();
  const [wishlist, setWishlist] = useState<string[]>([]);

  useEffect(() => {
    let batal = false;
    fetch("/api/sesi")
      .then((r) => (r.ok ? r.json() : { user: null, wishlist: [] }))
      .catch(() => ({ user: null, wishlist: [] }))
      .then((d: { user: SesiKlien | null; wishlist: string[] }) => {
        if (batal) return;
        setUser(d.user);
        setWishlist(d.wishlist);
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

  return <Konteks value={{ user, wishlist, ubahWishlist }}>{children}</Konteks>;
}
