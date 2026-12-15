import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

const daftar = ["Pilih kebutuhan", "Detail pesanan", "Konfirmasi"];

export function LangkahPesanan({ aktif, selesai = false }: { aktif: 1 | 2 | 3; selesai?: boolean }) {
  return (
    <ol aria-label="Langkah pemesanan" className="mb-8 grid grid-cols-3 gap-2 md:gap-6">
      {daftar.map((nama, i) => {
        const nomor = i + 1;
        const beres = nomor < aktif || selesai;
        const kini = nomor === aktif && !selesai;
        return (
          <li
            key={nama}
            aria-current={kini ? "step" : undefined}
            className={cn(
              "flex flex-col gap-2 border-b-2 pb-3 text-sm md:flex-row md:items-center md:gap-3",
              beres || kini ? "border-olive-deep" : "border-line text-muted"
            )}
          >
            <span
              aria-hidden
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold",
                beres || kini ? "bg-olive-deep text-paper" : "border border-line-strong"
              )}
            >
              {beres ? <Check className="size-4" /> : `0${nomor}`}
            </span>
            <span className={cn((beres || kini) && "font-semibold")}>{nama}</span>
            <span className={cn("text-muted", !(beres || kini) && "sr-only", "hidden md:inline")}>
              {beres ? "Selesai" : kini ? "Sedang diisi" : "Belum"}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
