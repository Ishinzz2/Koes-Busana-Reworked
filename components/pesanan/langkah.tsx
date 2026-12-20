import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

const daftar = ["Data & Pengantaran", "Metode & Bayar"];

export function LangkahPesanan({
  aktif,
  selesai = false,
}: {
  aktif: 1 | 2 | 3;
  selesai?: boolean;
}) {
  return (
    <ol
      aria-label="Langkah pemesanan"
      className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3"
    >
      {daftar.map((nama, i) => {
        const nomor = i + 1;
        const beres = nomor < aktif || selesai;
        const kini = nomor === aktif && !selesai;
        return (
          <li key={nama} aria-current={kini ? "step" : undefined} className="flex items-center gap-2 sm:gap-3">
            {i > 0 && <span aria-hidden className="hidden h-px w-5 bg-line sm:block" />}
            <div
              className={cn(
                "flex items-center gap-2.5 rounded-kartu border px-3.5 py-2 text-xs sm:text-sm transition-colors",
                kini
                  ? "border-olive-deep bg-panel font-semibold text-ink shadow-xs"
                  : beres
                    ? "border-line bg-panel text-ink"
                    : "border-line bg-paper text-muted"
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold",
                  kini
                    ? "bg-olive-deep text-paper"
                    : beres
                      ? "border border-olive-deep bg-sage text-olive-deep"
                      : "border border-line-strong text-muted"
                )}
              >
                {beres ? <Check className="size-3" strokeWidth={2.5} /> : nomor}
              </span>
              <span className="whitespace-nowrap">{nama}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
