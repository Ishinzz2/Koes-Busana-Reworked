import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Tabel({ kepala, children }: { kepala: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-2xl text-sm">
        <thead>
          <tr className="border-b border-line">
            {kepala.map((k) => (
              <th key={k} scope="col" className="eyebrow py-3 pr-4 text-left font-semibold">
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export const Sel = ({ className, ...sisa }: ComponentProps<"td">) => (
  <td className={cn("py-3 pr-4 align-top", className)} {...sisa} />
);
