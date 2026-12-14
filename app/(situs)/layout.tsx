import type { ReactNode } from "react";
import { Kerangka } from "@/components/situs/kerangka";

export default function LayoutSitus({ children }: { children: ReactNode }) {
  return <Kerangka>{children}</Kerangka>;
}
