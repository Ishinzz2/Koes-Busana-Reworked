import type { Metadata } from "next";
import { Kerangka } from "@/components/situs/kerangka";
import { TidakDitemukan } from "@/components/situs/tidak-ditemukan";

export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

export default function NotFound() {
  return (
    <Kerangka>
      <TidakDitemukan />
    </Kerangka>
  );
}
