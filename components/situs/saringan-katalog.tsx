"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { PilihanPolos, kelasIsian } from "@/components/ui/isian";
import { Tombol } from "@/components/ui/tombol";
import { TombolSaring } from "@/components/ui/tombol-saring";
import { cn } from "@/lib/cn";
import type { PilihanJenis } from "@/lib/jenis";
import type { Pilihan, PilihanSaringan, Saringan } from "@/lib/saringan";
import { WARNA } from "@/lib/warna";

const JEDA_KETIK = 350;

/**
 * Pencarian dan filter katalog. Barisnya menempel di bawah header supaya tetap
 * terjangkau saat menggulir. Nilainya hidup di URL supaya bisa dibagikan.
 */
export function SaringanKatalog({
  cari,
  urut,
  pilihanUrut,
  saringan,
  pilihanJenis,
  pilihan,
  total,
}: {
  cari: string;
  urut: string;
  pilihanUrut: { nilai: string; label: string }[];
  saringan: Saringan;
  pilihanJenis: { ada: PilihanJenis[]; kosong: PilihanJenis[] };
  pilihan: PilihanSaringan;
  total: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [kata, setKata] = useState(cari);
  const [buka, setBuka] = useState(false);
  const jeda = useRef<ReturnType<typeof setTimeout>>(undefined);
  const awalHasil = useRef<HTMLDivElement>(null);

  useEffect(() => () => clearTimeout(jeda.current), []);

  function terapkan(ubahan: Record<string, string>) {
    const q = new URLSearchParams(params);
    q.delete("halaman");
    for (const [k, v] of Object.entries(ubahan)) {
      if (v) q.set(k, v);
      else q.delete(k);
    }
    // Hasil baru dibaca dari atas; tanpa ini daftar yang memendek membuat layar melompat ke bawah.
    const awal = awalHasil.current;
    if (awal && awal.getBoundingClientRect().top < 0) awal.scrollIntoView({ block: "start", behavior: "instant" });
    router.replace(q.size > 0 ? `${pathname}?${q}` : pathname, { scroll: false });
  }

  const { ukuran, harga, warna, jenis } = saringan;
  const balik = (daftar: string[], nilai: string) =>
    (daftar.includes(nilai) ? daftar.filter((x) => x !== nilai) : [...daftar, nilai]).join(",");
  const aktif = [
    ...ukuran.map((u) => ({ label: `Ukuran ${u}`, lepas: { ukuran: balik(ukuran, u) } })),
    ...pilihan.harga.filter((h) => h.nilai === harga).map((h) => ({ label: h.label, lepas: { harga: "" } })),
    ...warna.map((w) => ({ label: w, lepas: { warna: balik(warna, w) } })),
  ];
  const kosongkan = () => terapkan({ jenis: "", ukuran: "", harga: "", warna: "" });

  // Di ponsel kedua pilihan ini berada di dalam panel Filter supaya baris yang menempel tetap pendek.
  const pilihJenis = (
    <PilihanPolos
      aria-label="Jenis baju"
      value={jenis ?? ""}
      onChange={(e) => terapkan({ jenis: e.target.value })}
    >
      <option value="">Semua jenis baju</option>
      {pilihanJenis.ada.map((j) => (
        <option key={j.slug} value={j.slug}>
          {j.nama} ({j.jumlah})
        </option>
      ))}
      {pilihanJenis.kosong.length > 0 && (
        <optgroup label="Bisa dibuat custom">
          {pilihanJenis.kosong.map((j) => (
            <option key={j.slug} value={j.slug}>
              {j.nama}
            </option>
          ))}
        </optgroup>
      )}
    </PilihanPolos>
  );
  const pilihUrut = (
    <PilihanPolos
      aria-label="Urutkan"
      value={urut}
      onChange={(e) => terapkan({ urut: e.target.value === "terbaru" ? "" : e.target.value })}
    >
      {pilihanUrut.map((p) => (
        <option key={p.nilai} value={p.nilai}>
          {p.label}
        </option>
      ))}
    </PilihanPolos>
  );
  const jumlahAktif = aktif.length + (jenis ? 1 : 0);

  return (
    <>
      <div ref={awalHasil} aria-hidden className="scroll-mt-14 lg:scroll-mt-19" />
      <form
        role="search"
        className="sticky top-14 z-20 flex gap-2 bg-paper py-3 md:gap-3 lg:top-19"
        onSubmit={(e) => {
          e.preventDefault();
          clearTimeout(jeda.current);
          terapkan({ cari: kata.trim() });
        }}
      >
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            name="cari"
            aria-label="Cari produk"
            maxLength={60}
            placeholder="Cari produk"
            className={cn(kelasIsian, "pl-11")}
            value={kata}
            onChange={(e) => {
              const nilai = e.target.value;
              setKata(nilai);
              clearTimeout(jeda.current);
              jeda.current = setTimeout(() => terapkan({ cari: nilai.trim() }), JEDA_KETIK);
            }}
          />
        </div>
        <div className="hidden w-48 md:block lg:w-52">{pilihJenis}</div>
        <div className="hidden w-44 md:block lg:w-48">{pilihUrut}</div>
        <Tombol varian="garis" className="min-h-12 shrink-0" aria-haspopup="dialog" onClick={() => setBuka(true)}>
          <SlidersHorizontal aria-hidden className="size-4" />
          Filter
          {jumlahAktif > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-olive-deep text-[11px] text-paper">
              {jumlahAktif}
              <span className="sr-only"> aktif</span>
            </span>
          )}
        </Tombol>
      </form>

      {aktif.length > 0 && (
        <ul aria-label="Filter aktif" className="flex flex-wrap items-center gap-2 pb-1">
          {aktif.map((a) => (
            <li key={a.label}>
              <button
                type="button"
                aria-label={`Hapus filter ${a.label}`}
                onClick={() => terapkan(a.lepas)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-linen px-3 text-sm hover:bg-beige-2"
              >
                {a.label}
                <X aria-hidden className="size-3.5" />
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={kosongkan} className="min-h-9 px-2 text-sm font-semibold underline">
              Hapus semua
            </button>
          </li>
        </ul>
      )}

      <Dialog buka={buka} onTutup={() => setBuka(false)} judul="Filter" sisi="kanan">
        <div className="grid gap-6">
          <div className="grid gap-4 md:hidden">
            <Kelompok judul="Jenis baju">{pilihJenis}</Kelompok>
            <Kelompok judul="Urutkan">{pilihUrut}</Kelompok>
          </div>
          <Kelompok judul="Ukuran">
            <Deretan
              pilihan={pilihan.ukuran}
              terpilih={ukuran}
              onPilih={(u) => terapkan({ ukuran: balik(ukuran, u) })}
            />
          </Kelompok>
          <Kelompok judul="Harga">
            <Deretan
              pilihan={pilihan.harga}
              terpilih={harga ? [harga] : []}
              onPilih={(h) => terapkan({ harga: h === harga ? "" : h })}
            />
          </Kelompok>
          {pilihan.warna.length > 0 && (
            <Kelompok judul="Warna">
              <Deretan
                pilihan={pilihan.warna}
                terpilih={warna}
                onPilih={(w) => terapkan({ warna: balik(warna, w) })}
              />
            </Kelompok>
          )}
          <div className="sticky bottom-0 -mx-5 grid grid-cols-[auto_minmax(0,1fr)] gap-3 border-t border-line bg-panel px-5 pt-4 pb-1 md:-mx-6 md:px-6">
            <Tombol varian="garis" disabled={jumlahAktif === 0} onClick={kosongkan}>
              Hapus semua
            </Tombol>
            <Tombol onClick={() => setBuka(false)}>{`Lihat ${total} produk`}</Tombol>
          </div>
        </div>
      </Dialog>
    </>
  );
}

const Kelompok = ({ judul, children }: { judul: string; children: ReactNode }) => (
  <div role="group" aria-label={judul}>
    <p className="mb-2 text-sm font-semibold">{judul}</p>
    {children}
  </div>
);

const Deretan = ({
  pilihan,
  terpilih,
  onPilih,
}: {
  pilihan: Pilihan[];
  terpilih: string[];
  onPilih: (nilai: string) => void;
}) => (
  <div className="flex flex-wrap gap-2">
    {pilihan.map((p) => {
      const aktif = terpilih.includes(p.nilai);
      return (
        <TombolSaring
          key={p.nilai}
          aktif={aktif}
          disabled={p.jumlah === 0 && !aktif}
          contoh={WARNA.find((w) => w.nama === p.nilai)?.hex}
          onClick={() => onPilih(p.nilai)}
        >
          {p.label} {`(${p.jumlah})`}
        </TombolSaring>
      );
    })}
  </div>
);
