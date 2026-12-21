"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/cn";

/** Detik tersisa sampai `tenggat`, diperbarui tiap detik; berhenti di 0. */
export function useSisaDetik(tenggat: Date | null) {
  const waktu = tenggat?.getTime() ?? null;
  const hitung = () => (waktu === null ? 0 : Math.max(0, Math.floor((waktu - Date.now()) / 1000)));
  const [sisa, setSisa] = useState(hitung);

  useEffect(() => {
    if (waktu === null) return;
    const ulang = () => setSisa(Math.max(0, Math.floor((waktu - Date.now()) / 1000)));
    ulang();
    const t = setInterval(ulang, 1000);
    return () => clearInterval(t);
  }, [waktu]);

  return sisa;
}

export const formatSisa = (detik: number) =>
  `${String(Math.floor(detik / 60)).padStart(2, "0")}:${String(detik % 60).padStart(2, "0")}`;

/** Lencana hitung mundur. Berubah warna di lima menit terakhir. */
export function LencanaHitungMundur({ sisa, className }: { sisa: number; className?: string }) {
  const genting = sisa <= 5 * 60;
  return (
    <span
      role="timer"
      aria-live="off"
      className={cn(
        "inline-flex items-center gap-2 rounded-kartu border px-3.5 py-2 text-xs font-semibold tabular-nums",
        genting ? "border-clay/40 bg-clay-soft text-clay-deep" : "border-line bg-linen text-ink",
        className
      )}
    >
      <Clock aria-hidden className="size-4" />
      {sisa > 0 ? `Sisa waktu bayar ${formatSisa(sisa)}` : "Waktu pembayaran habis"}
    </span>
  );
}
