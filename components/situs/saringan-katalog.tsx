"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { PilihanPolos, kelasIsian } from "@/components/ui/isian";
import { cn } from "@/lib/cn";
import type { PilihanJenis } from "@/lib/jenis";

const JEDA_KETIK = 350;

/** Pencarian, jenis baju, dan urutan. Nilainya hidup di URL supaya bisa dibagikan. */
export function SaringanKatalog({
  cari,
  urut,
  pilihan,
  jenis,
  pilihanJenis,
}: {
  cari: string;
  urut: string;
  /** Slug jenis baju yang dipilih, atau kosong. */
  jenis: string;
  pilihanJenis: { ada: PilihanJenis[]; kosong: PilihanJenis[] };
  pilihan: { nilai: string; label: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [kata, setKata] = useState(cari);
  const jeda = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(jeda.current), []);

  function terapkan(ubahan: Record<string, string>) {
    const q = new URLSearchParams(params);
    q.delete("halaman");
    for (const [k, v] of Object.entries(ubahan)) {
      if (v) q.set(k, v);
      else q.delete(k);
    }
    router.replace(q.size > 0 ? `${pathname}?${q}` : pathname, { scroll: false });
  }

  return (
    <form
      role="search"
      className="flex flex-col gap-4 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        clearTimeout(jeda.current);
        terapkan({ cari: kata.trim() });
      }}
    >
      <div className="sm:w-85">
        <label htmlFor="cari-produk" className="mb-1.5 block text-sm leading-5 font-semibold">
          Cari produk
        </label>
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
          />
          <input
            id="cari-produk"
            type="search"
            name="cari"
            maxLength={60}
            placeholder="Nama produk"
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
      </div>
      <div className="grid grid-cols-2 gap-3 sm:contents">
        <div className="min-w-0 sm:w-52">
          <label htmlFor="jenis-produk" className="mb-1.5 block text-sm leading-5 font-semibold">
            Jenis baju
          </label>
          <PilihanPolos id="jenis-produk" value={jenis} onChange={(e) => terapkan({ jenis: e.target.value })}>
            <option value="">Semua jenis</option>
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
        </div>
        <div className="min-w-0 sm:w-48">
          <label htmlFor="urut-produk" className="mb-1.5 block text-sm leading-5 font-semibold">
            Urutkan
          </label>
          <PilihanPolos
            id="urut-produk"
            value={urut}
            onChange={(e) => terapkan({ urut: e.target.value === "terbaru" ? "" : e.target.value })}
          >
            {pilihan.map((p) => (
              <option key={p.nilai} value={p.nilai}>
                {p.label}
              </option>
            ))}
          </PilihanPolos>
        </div>
      </div>
    </form>
  );
}
