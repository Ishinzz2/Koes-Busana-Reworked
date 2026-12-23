"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { modeLokal } from "@/sanity/lib/konfigurasi";

const kelola = [
  ["Ringkasan", "/admin"],
  ["Pesanan", "/admin/pesanan"],
  ["Pembayaran", "/admin/pembayaran"],
  ["Produk", "/admin/produk"],
  ["Inventaris", "/admin/inventaris"],
  ["Deadline", "/admin/deadline"],
  ["Laporan", "/admin/laporan"],
  ["Pengaturan", "/admin/pengaturan"],
  ["Keamanan", "/admin/keamanan"],
];
const kelas =
  "flex min-h-11 items-center rounded-tombol px-4 text-sm font-semibold whitespace-nowrap hover:bg-linen aria-[current]:bg-ink aria-[current]:text-paper";

export function NavAdmin() {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu admin" className="border-t border-line">
      <ul className="wadah flex gap-1 overflow-x-auto py-2 [scrollbar-width:none]">
        {kelola.map(([label, href]) => {
          const aktif = href === "/admin" ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} aria-current={aktif ? "page" : undefined} className={kelas}>
                {label}
              </Link>
            </li>
          );
        })}
        <li className="lg:ml-auto">
          <Link href="/" className={kelas}>
            Buka situs
          </Link>
        </li>
        {!modeLokal && (
          <li>
            <Link href="/studio" target="_blank" prefetch={false} className={kelas}>
              Panel konten
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}
