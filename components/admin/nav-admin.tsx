"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { modeLokal } from "@/sanity/lib/konfigurasi";
import { MENU_ADMIN, menuAktif } from "./menu-admin";

const kelas =
  "flex min-h-11 items-center rounded-tombol px-4 text-sm font-semibold whitespace-nowrap hover:bg-linen aria-[current]:bg-ink aria-[current]:text-paper";
const deretan = "wadah flex gap-1 overflow-x-auto [scrollbar-width:none]";

export function NavAdmin() {
  const { menu, tab } = menuAktif(usePathname());
  return (
    <>
      <nav aria-label="Menu admin" className="border-t border-line">
        <ul className={`${deretan} py-2`}>
          {MENU_ADMIN.map((m) => (
            <li key={m.href}>
              <Link href={m.href} aria-current={m === menu ? "page" : undefined} className={kelas}>
                {m.label}
              </Link>
            </li>
          ))}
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
      {menu?.tab && (
        <nav aria-label={`Bagian ${menu.label}`} className="border-t border-line bg-paper">
          <ul className={deretan}>
            {menu.tab.map((t) => (
              <li key={t.href}>
                <Link
                  href={t.href}
                  aria-current={t === tab ? "page" : undefined}
                  className="flex min-h-12 items-center border-b-2 border-transparent px-4 text-sm whitespace-nowrap text-muted hover:text-ink aria-[current]:border-ink aria-[current]:font-semibold aria-[current]:text-ink"
                >
                  {t.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
