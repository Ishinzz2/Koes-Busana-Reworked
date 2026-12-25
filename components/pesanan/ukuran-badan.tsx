"use client";

import { X } from "lucide-react";
import { PilihanPolos, kelasIsian } from "@/components/ui/isian";
import { Tombol } from "@/components/ui/tombol";
import { cn } from "@/lib/cn";
import { TITIK_UKUR } from "@/lib/ukuran";
import { MAKS_UKURAN, barisTampil, barisUkuran, galatNilai } from "./baris-ukuran";
import type { UkuranDraf } from "./draf";
import { GambarUkur } from "./gambar-ukur";

/**
 * Isian ukuran badan. Titik ukur yang dikenal bernama tetap dan disertai cara
 * mengukurnya; ukuran tambahan bisa diberi nama sendiri dan dihapus.
 */
export function EditorUkuran({
  baris,
  onUbah,
  wajib,
  diperiksa = false,
}: {
  /** Semua baris, termasuk yang sedang tidak tampil. */
  baris: UkuranDraf[];
  onUbah: (baris: UkuranDraf[]) => void;
  /** Titik yang harus diisi. Kosongkan untuk menampilkan semua titik tanpa kewajiban. */
  wajib?: string[];
  /** Tandai baris yang belum benar. */
  diperiksa?: boolean;
}) {
  const ubah = (kunci: string, ubahan: Partial<UkuranDraf>) =>
    onUbah(baris.map((b) => (b.kunci === kunci ? { ...b, ...ubahan } : b)));
  const tampil = barisTampil(baris, wajib);
  const dihitung = wajib ? tampil.filter((b) => !b.tambahan) : tampil;
  const terisi = dihitung.filter((b) => b.nilai.trim()).length;

  return (
    <div>
      <p className="mb-3 text-sm text-muted">
        {wajib
          ? `${terisi} dari ${dihitung.length} ukuran wajib terisi.`
          : `${terisi} dari ${dihitung.length} terisi. Makin lengkap makin cepat saat memesan; yang belum diketahui boleh dikosongkan.`}
      </p>
      <ul className="grid gap-4 sm:gap-3">
        {tampil.map((b, i) => {
          const nama = b.namaUkuran || `ukuran ${i + 1}`;
          const titik = b.tambahan ? undefined : TITIK_UKUR.find((t) => t.nama === b.namaUkuran);
          const harus = Boolean(wajib && !b.tambahan);
          const galat = diperiksa ? galatNilai(b, harus) : null;
          const id = `ukuran-${b.kunci}`;
          return (
            <li
              key={b.kunci}
              className={cn(
                "grid items-center gap-2",
                b.tambahan
                  ? "grid-cols-[1fr_6rem_2.75rem] sm:grid-cols-[minmax(0,1fr)_7rem_6rem_2.75rem]"
                  : "grid-cols-[1fr_6rem] sm:grid-cols-[minmax(0,1fr)_7rem_6rem]"
              )}
            >
              {titik ? (
                <div className="col-span-2 flex items-center gap-3 sm:col-span-1">
                  <GambarUkur nama={titik.nama} className="w-16 border border-line" />
                  <div className="min-w-0">
                    <label htmlFor={id} className="block text-sm font-semibold">
                      {titik.nama}
                    </label>
                    <p id={`${id}-cara`} className="text-xs leading-5 text-muted">
                      {titik.cara}
                    </p>
                  </div>
                </div>
              ) : (
                <input
                  aria-label={`Nama ukuran tambahan ${i + 1}`}
                  value={b.namaUkuran}
                  maxLength={80}
                  placeholder="Misalnya lingkar betis"
                  onChange={(e) => ubah(b.kunci, { namaUkuran: e.target.value })}
                  className={cn(kelasIsian, "col-span-3 sm:col-span-1")}
                />
              )}
              <input
                id={id}
                aria-label={titik ? undefined : `Nilai ${nama}`}
                aria-describedby={titik ? `${id}-cara` : undefined}
                aria-required={harus || undefined}
                aria-invalid={galat ? true : undefined}
                inputMode="decimal"
                value={b.nilai}
                placeholder="0"
                onChange={(e) => ubah(b.kunci, { nilai: e.target.value })}
                className={cn(kelasIsian, galat && "bg-clay-soft")}
              />
              <PilihanPolos
                aria-label={`Satuan ${nama}`}
                value={b.satuan}
                onChange={(e) => ubah(b.kunci, { satuan: e.target.value as "cm" | "inci" })}
              >
                <option value="cm">cm</option>
                <option value="inci">inci</option>
              </PilihanPolos>
              {b.tambahan && (
                <button
                  type="button"
                  aria-label={`Hapus ${nama}`}
                  onClick={() => onUbah(baris.filter((x) => x.kunci !== b.kunci))}
                  className="grid size-11 place-items-center rounded-tombol border border-line-strong hover:border-ink"
                >
                  <X aria-hidden className="size-4" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {tampil.length < MAKS_UKURAN && (
        <Tombol
          varian="polos"
          className="mt-2 -ml-5"
          onClick={() => onUbah([...baris, barisUkuran("", { tambahan: true })])}
        >
          + Tambah ukuran lain
        </Tombol>
      )}
    </div>
  );
}
