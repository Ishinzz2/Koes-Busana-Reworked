import type { Lampiran, Revisi } from "@/lib/tipe";

export const LampiranRevisi = ({ revisi }: { revisi: Pick<Revisi, "_id" | "lampiran"> }) => (
  <GaleriLampiran dasar={`/api/revisi/${revisi._id}/lampiran`} lampiran={revisi.lampiran} />
);

/** Foto pelanggan beserta catatannya. Gambar dilayani route privat `{dasar}/{urutan}`. */
export function GaleriLampiran({ dasar, lampiran }: { dasar: string; lampiran: Lampiran[] }) {
  if (lampiran.length === 0) return null;
  return (
    <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {lampiran.map((l, i) => {
        const src = `${dasar}/${i}`;
        return (
          <li key={l._key} className="min-w-0">
            <a href={src} target="_blank" rel="noopener" className="block">
              {/* Gambar privat dari route sendiri; next/image tidak bisa meneruskan sesi. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={l.catatan ? `Foto ${i + 1}: ${l.catatan}` : `Foto ${i + 1}`}
                loading="lazy"
                className="aspect-square w-full rounded-tombol border border-line object-cover"
              />
            </a>
            {l.catatan && <p className="mt-1 text-xs text-muted">{l.catatan}</p>}
          </li>
        );
      })}
    </ul>
  );
}
