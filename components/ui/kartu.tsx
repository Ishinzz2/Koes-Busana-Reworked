import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Kartu({ className, ...sisa }: ComponentProps<"section">) {
  return (
    <section
      className={cn("min-w-0 rounded-panel border border-line bg-panel p-5 md:p-6", className)}
      {...sisa}
    />
  );
}

export function JudulKartu({ children, aksi }: { children: ReactNode; aksi?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line pb-4">
      <h2 className="eyebrow">{children}</h2>
      {aksi}
    </div>
  );
}

/** Pasangan label dan nilai; bungkus dengan <dl>. */
export function Baris({
  label,
  children,
  besar = false,
}: {
  label: ReactNode;
  children: ReactNode;
  besar?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <dt className={cn("text-sm", besar ? "font-semibold" : "text-muted")}>{label}</dt>
      <dd
        className={cn(
          "text-right break-words",
          besar ? "font-serif text-xl leading-7 font-semibold" : "text-sm font-semibold"
        )}
      >
        {children}
      </dd>
    </div>
  );
}
