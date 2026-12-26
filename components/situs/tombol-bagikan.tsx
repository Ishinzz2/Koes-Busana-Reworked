"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { Tombol } from "@/components/ui/tombol";

/** Menu bagikan bawaan ponsel, atau salin tautan bila browser tidak punya. */
export function TombolBagikan({ judul, className }: { judul: string; className?: string }) {
  const [tersalin, setTersalin] = useState(false);

  async function bagikan() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: judul, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setTersalin(true);
      setTimeout(() => setTersalin(false), 2500);
    } catch {
      // Pengguna menutup menu bagikan, atau izin salin ditolak.
    }
  }

  return (
    <Tombol varian="polos" className={className} onClick={bagikan}>
      {tersalin ? <Check aria-hidden className="size-4" /> : <Share2 aria-hidden className="size-4" />}
      <span aria-live="polite">{tersalin ? "Tautan tersalin" : "Bagikan"}</span>
    </Tombol>
  );
}
