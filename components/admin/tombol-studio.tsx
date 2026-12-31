import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { Pesan } from "@/components/ui/halaman";
import { TombolLuar } from "@/components/ui/tombol";
import { cn } from "@/lib/cn";
import { modeLokal } from "@/sanity/lib/konfigurasi";

/** Tombol ke Studio di tab baru. Hilang di mode lokal, yang tidak punya Studio. */
export function TombolStudio({
  href,
  children,
  utama = false,
}: {
  href: string;
  children: ReactNode;
  utama?: boolean;
}) {
  if (modeLokal) return null;
  return (
    <TombolLuar href={href} varian={utama ? "utama" : "garis"}>
      {children}
      <ExternalLink aria-hidden className="size-4" />
    </TombolLuar>
  );
}

/** Versi teks untuk kepala kartu dan baris tabel. */
export function TautanStudio({
  href,
  label,
  children = "Edit",
  className,
}: {
  href: string;
  /** Nama lengkap untuk pembaca layar, misalnya "Edit harga Kemeja Linen". */
  label: string;
  children?: ReactNode;
  className?: string;
}) {
  if (modeLokal) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label}, buka Studio di tab baru`}
      className={cn("-my-2 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold underline", className)}
    >
      {children}
      <ExternalLink aria-hidden className="size-3.5" />
    </a>
  );
}

/** Penjelasan singkat di halaman yang isinya diedit lewat Studio. */
export function KeteranganStudio() {
  return (
    <Pesan className="mb-5">
      {modeLokal
        ? "Mode lokal memakai data contoh dan tidak punya Studio, jadi bagian ini hanya bisa dilihat."
        : "Data di sini hanya bisa dilihat. Tombol Edit membuka Studio di tab baru. Perubahan baru tampil di website setelah kamu klik “Tampilkan di website” di sana. Tunggu papan status di sana berubah hijau, lalu muat ulang halaman ini."}
    </Pesan>
  );
}
