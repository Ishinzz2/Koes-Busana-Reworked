"use client";

import { useSyncExternalStore } from "react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/cn";

function langgananDetik(beritahu: () => void) {
  const t = setInterval(beritahu, 1000);
  return () => clearInterval(t);
}
const detikSekarang = () => Math.floor(Date.now() / 1000);

/**
 * Detik tersisa sampai `tenggat`, diperbarui tiap detik dan berhenti di 0.
 * Bernilai null saat dirender di server dan selama hidrasi, supaya teks server
 * dan browser tidak berbeda satu detik.
 */
export function useSisaDetik(tenggat: Date | null): number | null {
  const sekarang = useSyncExternalStore(langgananDetik, detikSekarang, () => null);
  if (sekarang === null || tenggat === null) return null;
  return Math.max(0, Math.floor(tenggat.getTime() / 1000) - sekarang);
}

export const formatSisa = (detik: number) =>
  `${String(Math.floor(detik / 60)).padStart(2, "0")}:${String(detik % 60).padStart(2, "0")}`;

/** Lencana hitung mundur. Berubah warna di lima menit terakhir. */
export function LencanaHitungMundur({ sisa, className }: { sisa: number | null; className?: string }) {
  const genting = sisa !== null && sisa <= 5 * 60;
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
      {sisa === null
        ? "Menghitung sisa waktu…"
        : sisa > 0
          ? `Sisa waktu bayar ${formatSisa(sisa)}`
          : "Waktu pembayaran habis"}
    </span>
  );
}
