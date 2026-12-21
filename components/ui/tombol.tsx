import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const varian = {
  utama: "bg-olive-deep text-paper hover:bg-olive-hover",
  garis: "border border-line-strong bg-panel text-ink hover:border-ink",
  polos: "text-ink hover:bg-linen",
  terang: "bg-paper text-ink hover:bg-white",
  garisTerang: "border border-line-dark text-paper hover:border-paper",
  bahaya: "border border-clay text-clay-deep hover:bg-clay-soft",
};

type Gaya = { varian?: keyof typeof varian; className?: string };

function kelasTombol({ varian: v = "utama", className }: Gaya) {
  return cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-tombol px-5 py-2.5 text-sm leading-5 font-semibold transition-all duration-200 active:scale-[0.98]",
    "disabled:cursor-not-allowed disabled:border-transparent disabled:bg-linen disabled:text-muted disabled:active:scale-100",
    varian[v],
    className
  );
}

export function Tombol({
  varian,
  className,
  memuat = false,
  disabled,
  type = "button",
  children,
  ...sisa
}: ComponentProps<"button"> & Gaya & { memuat?: boolean }) {
  return (
    <button
      type={type}
      className={kelasTombol({ varian, className })}
      disabled={disabled || memuat}
      aria-busy={memuat || undefined}
      {...sisa}
    >
      {memuat && (
        <span
          aria-hidden
          className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
        />
      )}
      {children}
    </button>
  );
}

export function TombolTautan({ varian, className, ...sisa }: ComponentProps<typeof Link> & Gaya) {
  return <Link className={kelasTombol({ varian, className })} {...sisa} />;
}

/** Untuk alamat luar seperti WhatsApp dan Google Maps. */
export function TombolLuar({ varian, className, ...sisa }: ComponentProps<"a"> & Gaya) {
  return (
    <a
      className={kelasTombol({ varian, className })}
      target="_blank"
      rel="noopener noreferrer"
      {...sisa}
    />
  );
}
