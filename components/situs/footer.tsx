import Link from "next/link";
import type { PengaturanPublik } from "@/lib/pengaturan";
import { formatNomorWa, waLink } from "@/lib/site";
import { Logo } from "./logo";
import { menuInformasi, menuUtama } from "./navigasi";

const tautan = "inline-flex min-h-9 items-center hover:text-ink hover:underline";

export function Footer({ pengaturan: { toko, whatsapp } }: { pengaturan: PengaturanPublik }) {
  return (
    <footer className="tanpa-cetak mt-auto border-t border-line">
      <div className="wadah pt-8 pb-6 text-sm text-muted lg:pt-14">
        <div className="grid gap-10 lg:grid-cols-[2fr_1fr_1fr_1.4fr]">
          <div>
            <div className="text-ink">
              <Logo />
            </div>
            <p className="mt-4 hidden max-w-72 lg:block">
              Busana pilihan, sentuhan personal. Busana berkualitas dengan jahitan terbaik untuk setiap
              momen berharga.
            </p>
            <p className="mt-4 lg:hidden">{toko.ringkas}</p>
          </div>
          <Kolom judul="Jelajahi" menu={menuUtama} />
          <Kolom judul="Informasi" menu={menuInformasi} />
          <div className="hidden lg:block">
            <h2 className="eyebrow mb-2">Kontak</h2>
            <ul>
              <li className="flex min-h-9 items-center">{toko.alamat}, Indonesia</li>
              <li className="flex min-h-9 items-center">{toko.jam}</li>
              {whatsapp && (
                <li>
                  <a href={waLink(whatsapp)} target="_blank" rel="noopener noreferrer" className={tautan}>
                    WhatsApp {formatNomorWa(whatsapp)}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap justify-between gap-2 border-t border-line pt-5 lg:mt-12">
          <p>© Koes Busana · Katalog dan jahit busana custom</p>
          <p className="hidden lg:block">Kualitas jahitan, kenyamanan, dan detail yang bertahan lama.</p>
        </div>
      </div>
    </footer>
  );
}

function Kolom({ judul, menu }: { judul: string; menu: { label: string; href: string }[] }) {
  return (
    <nav aria-label={judul} className="hidden lg:block">
      <h2 className="eyebrow mb-2">{judul}</h2>
      <ul>
        {menu.map((m) => (
          <li key={m.label}>
            <Link href={m.href} className={tautan}>
              {m.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
