"use client";

import { Minus, Plus } from "lucide-react";

export const MAKS_JUMLAH = 99;

export function PengaturJumlah({
  nilai,
  onUbah,
  label = "Jumlah",
}: {
  nilai: number;
  onUbah: (nilai: number) => void;
  label?: string;
}) {
  const tombol = "grid size-11 place-items-center rounded-tombol hover:bg-linen disabled:text-line-strong";
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center rounded-tombol border border-line-strong bg-white"
    >
      <button
        type="button"
        aria-label="Kurangi"
        className={tombol}
        disabled={nilai <= 1}
        onClick={() => onUbah(nilai - 1)}
      >
        <Minus aria-hidden className="size-4" />
      </button>
      <output className="min-w-6 text-center text-sm font-semibold">{nilai}</output>
      <button
        type="button"
        aria-label="Tambah"
        className={tombol}
        disabled={nilai >= MAKS_JUMLAH}
        onClick={() => onUbah(nilai + 1)}
      >
        <Plus aria-hidden className="size-4" />
      </button>
    </div>
  );
}
