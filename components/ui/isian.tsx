"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

const kelasIsian =
  "block min-h-12 w-full rounded-tombol border border-line-strong bg-white px-4 py-2.5 text-base text-ink placeholder:text-muted aria-invalid:border-clay disabled:bg-linen";

type Bungkus = { label: string; bantuan?: ReactNode; galat?: string | null; className?: string };

/** Label, teks bantuan, dan pesan galat yang terhubung ke kontrolnya. */
function useBungkus({ label, bantuan, galat, className }: Bungkus) {
  const id = useId();
  const idKet = `${id}-ket`;
  return {
    atribut: {
      id,
      "aria-invalid": galat ? true : undefined,
      "aria-describedby": galat || bantuan ? idKet : undefined,
    },
    bungkus: (kontrol: ReactNode) => (
      <div className={className}>
        <label htmlFor={id} className="mb-1.5 block text-sm leading-5 font-semibold">
          {label}
        </label>
        {kontrol}
        {(galat || bantuan) && (
          <p
            id={idKet}
            className={cn("mt-1.5 text-sm leading-5", galat ? "text-clay-deep" : "text-muted")}
          >
            {galat || bantuan}
          </p>
        )}
      </div>
    ),
  };
}

export function Isian({ label, bantuan, galat, className, ...sisa }: ComponentProps<"input"> & Bungkus) {
  const { atribut, bungkus } = useBungkus({ label, bantuan, galat, className });
  return bungkus(<input className={kelasIsian} {...atribut} {...sisa} />);
}

export function Area({ label, bantuan, galat, className, ...sisa }: ComponentProps<"textarea"> & Bungkus) {
  const { atribut, bungkus } = useBungkus({ label, bantuan, galat, className });
  return bungkus(<textarea rows={3} className={kelasIsian} {...atribut} {...sisa} />);
}

export function Pilihan({ label, bantuan, galat, className, ...sisa }: ComponentProps<"select"> & Bungkus) {
  const { atribut, bungkus } = useBungkus({ label, bantuan, galat, className });
  return bungkus(<PilihanPolos {...atribut} {...sisa} />);
}

/** Select tanpa label terlihat; wajib diberi `aria-label` atau label luar. */
export function PilihanPolos({ className, ...sisa }: ComponentProps<"select">) {
  return (
    <div className="relative">
      <select className={cn(kelasIsian, "appearance-none pr-10", className)} {...sisa} />
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
      />
    </div>
  );
}

export { kelasIsian };
