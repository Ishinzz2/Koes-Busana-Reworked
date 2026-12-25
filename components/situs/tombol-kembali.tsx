"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import { indeksKembali } from "./navigasi";

type Entri = { key: string; url: string | null; index: number };
type Riwayat = { entries(): Entri[]; currentEntry: Entri | null; traverseTo(key: string): unknown };

/**
 * Kembali ke halaman yang tadi dibuka, lengkap dengan filter dan posisi gulirnya.
 * `href` dipakai bila tidak ada halaman sebelumnya atau browser belum mendukung riwayat ini.
 */
export function TombolKembali({ href, ...sisa }: ComponentProps<typeof Link> & { href: string }) {
  const pathname = usePathname();

  function kembali(e: MouseEvent) {
    // Ctrl/Shift + klik tetap membuka tab baru seperti tautan biasa.
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const riwayat = (window as unknown as { navigation?: Riwayat }).navigation;
    if (!riwayat?.currentEntry) return;
    const lewat = riwayat.entries().slice(0, riwayat.currentEntry.index);
    const i = indeksKembali(
      lewat.map((x) => (x.url ? new URL(x.url).pathname : "")),
      pathname
    );
    if (i >= 0) {
      e.preventDefault();
      riwayat.traverseTo(lewat[i].key);
    } else if (lewat.length === 0 && document.referrer.startsWith(`${location.origin}/`)) {
      // Dibuka di tab baru dari situs ini: tutup saja, halaman asalnya masih terbuka.
      // Bila browser menolak menutup, tautan cadangan tetap berjalan.
      window.close();
    }
  }

  return <Link href={href} onClick={kembali} {...sisa} />;
}
