import type { ComponentProps, ReactNode } from "react";
import { TombolLuar } from "@/components/ui/tombol";
import { waLink, whatsappNumber } from "@/lib/site";

/** Tombol WhatsApp berisi pesan siap pakai. Hilang bila nomor belum diatur. */
export function TombolWa({
  pesan,
  children = "Chat WhatsApp",
  varian = "garis",
  className,
}: {
  pesan?: string;
  children?: ReactNode;
  varian?: ComponentProps<typeof TombolLuar>["varian"];
  className?: string;
}) {
  if (!whatsappNumber) return null;
  return (
    <TombolLuar href={waLink(pesan)} varian={varian} className={className}>
      {children}
    </TombolLuar>
  );
}
