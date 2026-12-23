"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { PengaturanPublik } from "@/lib/pengaturan";

const Konteks = createContext<PengaturanPublik | null>(null);

/** Membawa pengaturan toko dari server ke komponen klien. */
export function PengaturanProvider({ nilai, children }: { nilai: PengaturanPublik; children: ReactNode }) {
  return <Konteks value={nilai}>{children}</Konteks>;
}

export function usePengaturan(): PengaturanPublik {
  const nilai = useContext(Konteks);
  if (!nilai) throw new Error("usePengaturan dipakai di luar PengaturanProvider");
  return nilai;
}
