"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

/** Dialog bawaan browser: fokus terkunci, Esc menutup, latar tidak bisa diklik. */
export function Dialog({
  buka,
  onTutup,
  judul,
  children,
  sisi = "tengah",
}: {
  buka: boolean;
  onTutup: () => void;
  judul: string;
  children: ReactNode;
  sisi?: "tengah" | "kanan";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const idJudul = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (buka && !d.open) d.showModal();
    if (!buka && d.open) d.close();
  }, [buka]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={idJudul}
      onClose={onTutup}
      onClick={(e) => e.target === ref.current && onTutup()}
      className={cn(
        "bg-panel text-ink backdrop:bg-ink/55 backdrop:backdrop-blur-[2px]",
        sisi === "tengah"
          ? "m-auto max-h-[90dvh] w-[calc(100%-2.5rem)] max-w-lg rounded-sheet border border-line open:animasi-dialog"
          : "mr-0 ml-auto h-dvh max-h-none w-[min(21rem,86vw)] max-w-none open:animasi-laci"
      )}
    >
      {buka && (
        <div className={cn("p-5 md:p-6", sisi === "kanan" ? "animasi-laci" : "animasi-dialog")}>
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 id={idJudul} className="judul-3">
              {judul}
            </h2>
            <button
              type="button"
              onClick={onTutup}
              aria-label="Tutup"
              className="-mr-2 grid size-11 shrink-0 place-items-center rounded-tombol hover:bg-linen"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
