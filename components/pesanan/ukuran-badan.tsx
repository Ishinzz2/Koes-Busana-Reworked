"use client";

import { X } from "lucide-react";
import { PilihanPolos, kelasIsian } from "@/components/ui/isian";
import { Tombol } from "@/components/ui/tombol";
import type { Ukuran } from "@/lib/tipe";
import { kunciBaru, type UkuranDraf } from "./draf";

export const NAMA_UKURAN = [
  "Lingkar dada",
  "Lingkar pinggang",
  "Lingkar pinggul",
  "Panjang lengan",
  "Lebar bahu",
  "Panjang badan",
  "Panjang celana",
];

const MAKS_BARIS = 20;

export const barisUkuran = (
  namaUkuran: string,
  nilai = "",
  satuan: "cm" | "inci" = "cm"
): UkuranDraf => ({ kunci: kunciBaru(), namaUkuran, nilai, satuan });

export const dariProfil = (ukuran: Ukuran[]): UkuranDraf[] =>
  ukuran.map((u) => barisUkuran(u.namaUkuran, String(u.nilai), u.satuan === "inci" ? "inci" : "cm"));

/** Baris kosong diabaikan; koma desimal diterima. */
export const keUkuran = (baris: UkuranDraf[]): Ukuran[] =>
  baris
    .filter((b) => b.nilai.trim())
    .map((b) => ({
      namaUkuran: b.namaUkuran.trim(),
      nilai: Number(b.nilai.replace(",", ".")),
      satuan: b.satuan,
    }));

export function galatUkuran(baris: UkuranDraf[]): string | null {
  for (const u of keUkuran(baris)) {
    if (u.namaUkuran.length < 2) return "Beri nama pada setiap ukuran yang diisi.";
    if (!(u.nilai >= 1 && u.nilai <= 500)) return `${u.namaUkuran} harus angka antara 1 dan 500.`;
  }
  return null;
}

export function EditorUkuran({
  baris,
  onUbah,
}: {
  baris: UkuranDraf[];
  onUbah: (baris: UkuranDraf[]) => void;
}) {
  const ubah = (kunci: string, ubahan: Partial<UkuranDraf>) =>
    onUbah(baris.map((b) => (b.kunci === kunci ? { ...b, ...ubahan } : b)));
  const berikutnya = NAMA_UKURAN.find((n) => !baris.some((b) => b.namaUkuran === n)) ?? "";

  return (
    <div>
      <ul className="grid gap-4 sm:gap-3">
        {baris.map((b, i) => (
          <li
            key={b.kunci}
            className="grid grid-cols-[1fr_6rem_2.75rem] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_7rem_7rem_2.75rem]"
          >
            <input
              aria-label={`Bagian badan ${i + 1}`}
              list="nama-ukuran"
              value={b.namaUkuran}
              maxLength={80}
              placeholder="Bagian badan"
              onChange={(e) => ubah(b.kunci, { namaUkuran: e.target.value })}
              className={`${kelasIsian} col-span-3 sm:col-span-1`}
            />
            <input
              aria-label={`Nilai ${b.namaUkuran || `ukuran ${i + 1}`}`}
              inputMode="decimal"
              value={b.nilai}
              placeholder="0"
              onChange={(e) => ubah(b.kunci, { nilai: e.target.value })}
              className={kelasIsian}
            />
            <PilihanPolos
              aria-label={`Satuan ${b.namaUkuran || `ukuran ${i + 1}`}`}
              value={b.satuan}
              onChange={(e) => ubah(b.kunci, { satuan: e.target.value as "cm" | "inci" })}
            >
              <option value="cm">cm</option>
              <option value="inci">inci</option>
            </PilihanPolos>
            <button
              type="button"
              aria-label={`Hapus ${b.namaUkuran || `ukuran ${i + 1}`}`}
              onClick={() => onUbah(baris.filter((x) => x.kunci !== b.kunci))}
              className="grid size-11 place-items-center rounded-tombol border border-line-strong hover:border-ink"
            >
              <X aria-hidden className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <datalist id="nama-ukuran">
        {NAMA_UKURAN.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>
      {baris.length < MAKS_BARIS && (
        <Tombol
          varian="polos"
          className="mt-2 -ml-5"
          onClick={() => onUbah([...baris, barisUkuran(berikutnya)])}
        >
          + Tambah baris ukuran
        </Tombol>
      )}
    </div>
  );
}
