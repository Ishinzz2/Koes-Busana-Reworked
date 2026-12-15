import type { ReactNode } from "react";
import { Penggaris } from "@/components/ui/halaman";

export function PanelAuth({
  judul,
  pengantar,
  children,
  sisi,
}: {
  judul: string;
  pengantar: ReactNode;
  children: ReactNode;
  sisi: { judul: string; teks: string; poin: string[] };
}) {
  return (
    <div className="wadah grid gap-10 py-8 md:py-16 lg:grid-cols-2 lg:gap-20">
      <div className="w-full max-w-lg">
        <p className="eyebrow hidden lg:block">Akun</p>
        <h1 className="judul-1 lg:mt-3">{judul}</h1>
        <p className="mt-3 mb-8 text-muted">{pengantar}</p>
        {children}
      </div>
      <aside className="permukaan-gelap hidden flex-col justify-between gap-16 rounded-sheet bg-olive-deep p-12 text-paper lg:flex">
        <div>
          <Penggaris className="text-on-dark" />
          <h2 className="judul-2 mt-8">{sisi.judul}</h2>
          <p className="mt-3 text-on-dark">{sisi.teks}</p>
        </div>
        <ol className="grid gap-4 text-sm">
          {sisi.poin.map((p, i) => (
            <li key={p} className="flex gap-4 border-t border-paper/20 pt-4">
              <span aria-hidden className="font-semibold">
                0{i + 1}
              </span>
              {p}
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
