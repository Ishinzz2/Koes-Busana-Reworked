import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Tombol pilihan yang bisa ditekan dan dilepas, untuk ukuran, harga, dan warna. */
export function TombolSaring({
  aktif,
  contoh,
  className,
  children,
  ...sisa
}: ComponentProps<"button"> & { aktif: boolean; /** Kode warna untuk bulatan contoh. */ contoh?: string }) {
  return (
    <button
      type="button"
      aria-pressed={aktif}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-panel px-4 text-sm hover:border-ink disabled:cursor-not-allowed disabled:border-line disabled:text-muted aria-pressed:border-olive-deep aria-pressed:bg-olive-deep aria-pressed:font-semibold aria-pressed:text-paper",
        className
      )}
      {...sisa}
    >
      {contoh && (
        <span
          aria-hidden
          className="size-4 rounded-full border border-line-strong"
          style={{ backgroundColor: contoh }}
        />
      )}
      {children}
    </button>
  );
}
