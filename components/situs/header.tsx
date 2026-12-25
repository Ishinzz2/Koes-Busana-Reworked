"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, Heart, Menu, Search, ShoppingBag, User } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { kelasIsian } from "@/components/ui/isian";
import { Tombol, TombolTautan } from "@/components/ui/tombol";
import { cn } from "@/lib/cn";
import { useBahasa } from "./bahasa";
import { Logo } from "./logo";
import { infoTurunan, menuInformasi, menuUtama } from "./navigasi";
import { useSesi } from "./sesi";
import { TombolKembali } from "./tombol-kembali";

const ikon = "grid size-11 place-items-center rounded-tombol hover:bg-linen";

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, favoritBaru } = useSesi();
  const { bahasa, setBahasa } = useBahasa();
  const [laci, setLaci] = useState(false);
  const [cariBuka, setCariBuka] = useState(false);
  const [kataCari, setKataCari] = useState("");
  const [jumlahKeranjang, setJumlahKeranjang] = useState(0);

  useEffect(() => {
    // Keranjang milik akun: tamu tidak melihat jumlah dari draf yang tertinggal.
    if (!user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setJumlahKeranjang(0);
      return;
    }
    try {
      const draf = JSON.parse(sessionStorage.getItem("koes-draf-pesanan") ?? "null");
      if (draf && Array.isArray(draf.items)) {
        const total = draf.items.reduce((n: number, i: { jumlah?: number }) => n + (i.jumlah ?? 1), 0);
        setJumlahKeranjang(total);
      }
    } catch {
      // Abaikan jika storage tidak tersedia.
    }
  }, [pathname, user]);

  const gantiBahasa = (lang: "id" | "en") => {
    setBahasa(lang);
  };

  const turunan = infoTurunan(pathname);
  const akun = user
    ? { label: bahasa === "en" ? "My account" : "Akun saya", href: "/akun" }
    : { label: bahasa === "en" ? "Sign in" : "Masuk", href: "/masuk" };

  return (
    <header className="tanpa-cetak sticky top-0 z-30 border-b border-line bg-paper">
      <div className="wadah flex h-14 items-center justify-between gap-4 lg:h-19">
        {turunan && (
          <TombolKembali
            href={turunan.kembali}
            className="-ml-3 flex min-h-11 items-center pr-2 font-semibold lg:hidden"
          >
            <ChevronLeft aria-hidden className="m-3 size-5" />
            <span className="sr-only">Kembali dari </span>
            {turunan.judul}
          </TombolKembali>
        )}
        <div className={cn(turunan && "hidden lg:block")}>
          <Logo />
        </div>

        <nav aria-label="Menu utama" className="hidden lg:block">
          <Suspense fallback={<DaftarMenu aktif={null} />}>
            <MenuAktif pathname={pathname} />
          </Suspense>
        </nav>

        <div className="flex items-center gap-1 lg:gap-2">
          {/* ID | EN */}
          <div
            role="group"
            aria-label={bahasa === "en" ? "Language" : "Bahasa"}
            // Di layar kecil pilihan bahasa pindah ke menu laci agar header tidak melebar.
            className="mr-1 hidden items-center text-xs font-semibold tracking-wider sm:flex"
          >
            <button
              type="button"
              onClick={() => gantiBahasa("id")}
              aria-pressed={bahasa === "id"}
              className={cn(
                "px-1.5 py-1 transition-colors",
                bahasa === "id"
                  ? "text-ink underline decoration-2 underline-offset-4"
                  : "text-muted hover:text-ink"
              )}
            >
              ID
            </button>
            <span aria-hidden className="text-line-strong">
              |
            </span>
            <button
              type="button"
              onClick={() => gantiBahasa("en")}
              aria-pressed={bahasa === "en"}
              className={cn(
                "px-1.5 py-1 transition-colors",
                bahasa === "en"
                  ? "text-ink underline decoration-2 underline-offset-4"
                  : "text-muted hover:text-ink"
              )}
            >
              EN
            </button>
          </div>

          {/* Search */}
          <button
            type="button"
            onClick={() => setCariBuka(true)}
            aria-label={bahasa === "en" ? "Search products" : "Cari busana"}
            className={cn(ikon, "hidden sm:grid")}
          >
            <Search aria-hidden className="size-5" strokeWidth={1.6} />
          </button>

          {/* Akun */}
          <Link
            href={akun.href}
            aria-label={akun.label}
            title={akun.label}
            className={ikon}
          >
            <User aria-hidden className="size-5" strokeWidth={1.6} />
          </Link>

          {/* Favorit */}
          <Link
            href="/wishlist"
            aria-label={bahasa === "en" ? "Favorites" : "Favorit"}
            title={bahasa === "en" ? "Favorites" : "Favorit"}
            className={cn(ikon, "relative")}
          >
            <Heart aria-hidden className="size-5" strokeWidth={1.6} />
            <span className="sr-only">
              {bahasa === "en" ? "Favorites" : "Favorit"}
              {favoritBaru > 0 &&
                (bahasa === "en" ? `, ${favoritBaru} newly saved` : `, ${favoritBaru} baru disimpan`)}
            </span>
            {favoritBaru > 0 && (
              <span aria-hidden className="absolute top-2 right-2 size-2 rounded-full bg-clay" />
            )}
          </Link>

          {/* Keranjang (langsung menuju Form Pemesanan) */}
          <Link
            href="/pesanan"
            aria-label={bahasa === "en" ? "Shopping bag" : "Keranjang belanja"}
            title={bahasa === "en" ? "Shopping bag" : "Keranjang"}
            className={cn(ikon, "relative")}
          >
            <ShoppingBag aria-hidden className="size-5" strokeWidth={1.6} />
            {jumlahKeranjang > 0 && (
              <span className="absolute top-1.5 right-1.5 grid size-4 place-items-center rounded-full bg-olive-deep text-[10px] font-semibold text-paper">
                {jumlahKeranjang}
              </span>
            )}
          </Link>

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
          <div className="flex items-center justify-between gap-3 border-t border-line py-3 sm:hidden">
            <button
              type="button"
              onClick={() => {
                setLaci(false);
                setCariBuka(true);
              }}
              className="flex min-h-11 items-center gap-2 font-semibold"
            >
              <Search aria-hidden className="size-5" strokeWidth={1.6} />
              {bahasa === "en" ? "Search products" : "Cari busana"}
            </button>
            <div role="group" aria-label={bahasa === "en" ? "Language" : "Bahasa"} className="flex gap-1">
              {(["id", "en"] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => gantiBahasa(b)}
                  aria-pressed={bahasa === b}
                  className="min-h-11 min-w-11 rounded-tombol text-sm font-semibold uppercase aria-pressed:bg-ink aria-pressed:text-paper"
                >
                  {b}
                </button>
              ))}
            </div>
          </div>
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

      {/* Dialog Pencarian */}
      <Dialog
        buka={cariBuka}
        onTutup={() => setCariBuka(false)}
        judul={bahasa === "en" ? "Search Catalog" : "Cari Busana"}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const q = kataCari.trim();
            setCariBuka(false);
            router.push(q ? `/katalog?cari=${encodeURIComponent(q)}` : "/katalog");
          }}
          className="grid gap-3"
        >
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              autoFocus
              value={kataCari}
              onChange={(e) => setKataCari(e.target.value)}
              placeholder={bahasa === "en" ? "Search shirt, batik, kebaya..." : "Cari kemeja, batik, kebaya..."}
              className={cn(kelasIsian, "pl-11")}
            />
          </div>
          <Tombol type="submit" className="w-full">
            {bahasa === "en" ? "Search" : "Cari di Katalog"}
          </Tombol>
        </form>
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
            className="relative flex min-h-11 items-center px-2 text-sm xl:px-3 transition-colors duration-200 hover:text-olive after:absolute after:inset-x-2 xl:after:inset-x-3 after:bottom-1.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-ink after:transition-transform after:duration-250 after:ease-out hover:after:scale-x-100 aria-[current]:font-semibold aria-[current]:after:scale-x-100"
          >
            {m.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
