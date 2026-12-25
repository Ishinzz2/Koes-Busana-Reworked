"use client";

import type { ComponentProps, ReactNode } from "react";
import { TombolLuar } from "@/components/ui/tombol";
import { waLink } from "@/lib/site";
import { usePengaturan } from "./pengaturan";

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
  const { whatsapp } = usePengaturan();
  if (!whatsapp) return null;
  return (
    <TombolLuar href={waLink(whatsapp, pesan)} varian={varian} className={className}>
      {children}
    </TombolLuar>
  );
}
