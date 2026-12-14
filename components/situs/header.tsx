"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronLeft, Heart, Menu } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { TombolTautan } from "@/components/ui/tombol";
import { cn } from "@/lib/cn";
import { Logo } from "./logo";
import { infoTurunan, menuInformasi, menuUtama } from "./navigasi";
import { useSesi } from "./sesi";

const ikon = "grid size-11 place-items-center rounded-tombol hover:bg-linen";

export function Header() {
  const pathname = usePathname();
  const { user, wishlist } = useSesi();
  const [laci, setLaci] = useState(false);
  const turunan = infoTurunan(pathname);
  const akun = user ? { label: "Akun saya", href: "/akun" } : { label: "Masuk", href: "/masuk" };

  return (
    <header className="tanpa-cetak sticky top-0 z-30 border-b border-line bg-paper">
      <div className="wadah flex h-14 items-center justify-between gap-4 lg:h-19">
        {turunan && (
          <Link
            href={turunan.kembali}
            className="-ml-3 flex min-h-11 items-center pr-2 font-semibold lg:hidden"
          >
            <ChevronLeft aria-hidden className="m-3 size-5" />
            <span className="sr-only">Kembali dari </span>
            {turunan.judul}
          </Link>
        )}
        <div className={cn(turunan && "hidden lg:block")}>
          <Logo />
        </div>

        <nav aria-label="Menu utama" className="hidden lg:block">
          <Suspense fallback={<DaftarMenu aktif={null} />}>
            <MenuAktif pathname={pathname} />
          </Suspense>
        </nav>

        <div className="flex items-center gap-1 lg:gap-3">
          <Link href="/wishlist" className={cn(ikon, "relative")}>
            <Heart aria-hidden className="size-5" strokeWidth={1.6} />
            <span className="sr-only">
              Wishlist{wishlist.length > 0 && `, ${wishlist.length} model tersimpan`}
            </span>
            {wishlist.length > 0 && (
              <span aria-hidden className="absolute top-2 right-2 size-2 rounded-full bg-clay" />
            )}
          </Link>
          <Link
            href={akun.href}
            className="hidden min-h-11 items-center rounded-tombol px-3 text-sm font-semibold hover:bg-linen lg:flex"
          >
            {akun.label}
          </Link>
          <TombolTautan href="/pesanan" varian="garis" className="hidden lg:inline-flex">
            Mulai pemesanan
          </TombolTautan>
          <button
            type="button"
            aria-label="Buka menu"
            aria-haspopup="dialog"
            onClick={() => setLaci(true)}
            className={cn(ikon, "-mr-3 lg:hidden")}
          >
            <Menu aria-hidden className="size-5" />
          </button>
        </div>
      </div>

      <Dialog buka={laci} onTutup={() => setLaci(false)} judul="Menu" sisi="kanan">
        {/* Klik tautan mana pun menutup laci. */}
        <div onClick={(e) => (e.target as HTMLElement).closest("a") && setLaci(false)}>
          <nav aria-label="Menu" className="border-t border-line py-3">
            {menuUtama.map((m) => (
              <Link key={m.label} href={m.href} className="flex min-h-11 items-center font-semibold">
                {m.label}
              </Link>
            ))}
          </nav>
          <nav aria-label="Informasi" className="border-t border-line py-3 text-sm text-muted">
            {menuInformasi.map((m) => (
              <Link key={m.label} href={m.href} className="flex min-h-11 items-center">
                {m.label}
              </Link>
            ))}
          </nav>
          <div className="grid gap-2">
            <TombolTautan href="/pesanan">Mulai pemesanan</TombolTautan>
            <TombolTautan href={akun.href} varian="garis">
              {akun.label}
            </TombolTautan>
          </div>
        </div>
      </Dialog>
    </header>
  );
}

function MenuAktif({ pathname }: { pathname: string }) {
  const kategori = useSearchParams().get("kategori");
  const aktif = menuUtama.find((m) =>
    pathname === "/katalog" && kategori
      ? m.kategori === kategori
      : !m.kategori && pathname.startsWith(m.href)
  );
  return <DaftarMenu aktif={aktif?.label ?? null} />;
}

function DaftarMenu({ aktif }: { aktif: string | null }) {
  return (
    <ul className="flex gap-1">
      {menuUtama.map((m) => (
        <li key={m.label}>
          <Link
            href={m.href}
            aria-current={aktif === m.label ? "page" : undefined}
            className="relative flex min-h-11 items-center px-3 text-sm hover:text-olive aria-[current]:font-semibold aria-[current]:after:absolute aria-[current]:after:inset-x-3 aria-[current]:after:bottom-1.5 aria-[current]:after:h-0.5 aria-[current]:after:bg-ink"
          >
            {m.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
