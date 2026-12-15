import type { ReactNode } from "react";
import { KepalaHalaman } from "@/components/ui/halaman";

export type PasalDokumen = { id: string; judul: string; isi: ReactNode };

export function Dokumen({
  judul,
  pengantar,
  berlaku,
  pasal,
}: {
  judul: string;
  pengantar: string;
  berlaku: string;
  pasal: PasalDokumen[];
}) {
  return (
    <div className="wadah py-8 md:py-16">
      <KepalaHalaman eyebrow="Dokumen" judul={judul}>
        <p>{pengantar}</p>
        <p className="mt-2 text-sm">Berlaku sejak {berlaku}.</p>
      </KepalaHalaman>
      <div className="grid items-start gap-10 lg:grid-cols-[18rem_1fr] lg:gap-20">
        <nav
          aria-label="Isi dokumen"
          className="rounded-panel border border-line bg-panel p-5 lg:sticky lg:top-24"
        >
          <h2 className="eyebrow mb-2">Isi dokumen</h2>
          <ol className="text-sm">
            {pasal.map((p, i) => (
              <li key={p.id}>
                <a href={`#${p.id}`} className="flex min-h-11 items-center gap-3 hover:underline">
                  <span className="text-muted">{i + 1}.</span>
                  {p.judul}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="max-w-2xl">
          {pasal.map((p, i) => (
            <section key={p.id} id={p.id} className="border-b border-line py-8 first:pt-0 last:border-0">
              <h2 className="judul-3">
                {i + 1}. {p.judul}
              </h2>
              <div className="mt-3 grid gap-3 text-muted">{p.isi}</div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
