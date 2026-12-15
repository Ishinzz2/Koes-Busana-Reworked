import { cn } from "@/lib/cn";
import { labelStatus } from "@/lib/admin-labels";

const tahap = ["baru", "dipotong", "dijahit", "finishing", "siap", "selesai"];

export function AlurProduksi({ status }: { status: string }) {
  const kini = tahap.indexOf(status);
  return (
    <ol aria-label="Alur produksi" className="grid gap-y-1 sm:grid-cols-6">
      {tahap.map((t, i) => {
        const lewat = i <= kini;
        return (
          <li
            key={t}
            aria-current={i === kini ? "step" : undefined}
            className={cn(
              "flex items-center gap-2 py-1 text-sm sm:border-b-2 sm:pb-3",
              lewat ? "font-semibold sm:border-olive-deep" : "text-muted sm:border-line"
            )}
          >
            <span
              aria-hidden
              className={cn("size-2.5 shrink-0 rounded-full", lewat ? "bg-olive-deep" : "bg-line")}
            />
            {labelStatus[t]}
          </li>
        );
      })}
    </ol>
  );
}
