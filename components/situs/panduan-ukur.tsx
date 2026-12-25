"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { GambarUkur } from "@/components/pesanan/gambar-ukur";
import { Pilihan } from "@/components/ui/isian";
import { Tombol } from "@/components/ui/tombol";
import { cn } from "@/lib/cn";
import {
  KELOMPOK_UKURAN,
  TITIK_UKUR,
  labelKelompok,
  pemakaiTitik,
  titikWajib,
  type KelompokUkuran,
} from "@/lib/ukuran";

const labelPilihan = (k: KelompokUkuran | null) =>
  k ? `${labelKelompok[k]} (${titikWajib([k]).length})` : `Semua (${TITIK_UKUR.length})`;

/**
 * Panduan satu titik per tampilan: pilih pakaian, lalu buka titiknya dari daftar
 * atau maju satu per satu. Tinggi halaman tetap, berapa pun jumlah titiknya.
 */
export function PanduanUkur() {
  const [kelompok, setKelompok] = useState<KelompokUkuran | null>(null);
  const [nama, setNama] = useState(TITIK_UKUR[0].nama);
  const dipakai = kelompok ? titikWajib([kelompok]) : null;
  const titik = TITIK_UKUR.filter((t) => !dipakai || dipakai.includes(t.nama));
  const urutan = Math.max(0, titik.findIndex((t) => t.nama === nama));
  const aktif = titik[urutan];
  const pemakai = pemakaiTitik(aktif.nama);

  function pilihKelompok(k: KelompokUkuran | null) {
    setKelompok(k);
    setNama(k ? titikWajib([k])[0] : TITIK_UKUR[0].nama);
  }

  return (
    <div>
      {/* Di ponsel deretan tombol terlalu tinggi, jadi diganti satu menu pilihan. */}
      <Pilihan
        className="mb-4 sm:hidden"
        label="Pakaian yang dijahit"
        value={kelompok ?? ""}
        onChange={(e) => pilihKelompok((e.target.value || null) as KelompokUkuran | null)}
      >
        {[null, ...KELOMPOK_UKURAN].map((k) => (
          <option key={k ?? "semua"} value={k ?? ""}>
            {labelPilihan(k)}
          </option>
        ))}
      </Pilihan>
      <div role="group" aria-label="Saring menurut pakaian" className="mb-5 hidden flex-wrap gap-2 sm:flex">
        {[null, ...KELOMPOK_UKURAN].map((k) => (
          <button
            key={k ?? "semua"}
            type="button"
            aria-pressed={kelompok === k}
            onClick={() => pilihKelompok(k)}
            className="min-h-10 rounded-full border border-line-strong bg-panel px-4 text-sm hover:border-ink aria-pressed:border-olive-deep aria-pressed:bg-olive-deep aria-pressed:font-semibold aria-pressed:text-paper"
          >
            {labelPilihan(k)}
          </button>
        ))}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-8">
        <section
          aria-label="Cara mengukur"
          className="flex flex-col gap-4 rounded-panel border border-line bg-panel p-4 md:p-6 lg:order-2"
        >
          <div className="flex gap-4 md:gap-6">
            <GambarUkur nama={aktif.nama} className="w-28 border border-line sm:w-40" />
            {/* Tinggi minimum menjaga tombol di bawah tidak bergeser saat berpindah titik. */}
            <div aria-live="polite" className="min-h-52 min-w-0">
              <p className="text-sm text-muted">
                {urutan + 1} dari {titik.length}
              </p>
              <h2 className="judul-3 mt-1">{aktif.nama}</h2>
              <p className="mt-2">{aktif.cara}</p>
              <p className="mt-2 text-sm text-muted">Contoh: {aktif.contoh}</p>
              {pemakai.length === 0 && <p className="mt-1 text-sm text-muted">Pelengkap, tidak wajib.</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Tombol varian="garis" disabled={urutan === 0} onClick={() => setNama(titik[urutan - 1].nama)}>
              <ChevronLeft aria-hidden className="size-4" /> Sebelumnya
            </Tombol>
            <Tombol disabled={urutan === titik.length - 1} onClick={() => setNama(titik[urutan + 1].nama)}>
              Berikutnya <ChevronRight aria-hidden className="size-4" />
            </Tombol>
          </div>
        </section>

        <ol aria-label="Titik ukur" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {titik.map((t, i) => (
            <li key={t.nama}>
              <button
                type="button"
                aria-current={t.nama === aktif.nama ? "true" : undefined}
                onClick={() => setNama(t.nama)}
                className={cn(
                  "flex min-h-11 w-full items-center gap-2 rounded-tombol border px-3 py-1.5 text-left text-sm leading-5",
                  t.nama === aktif.nama
                    ? "border-olive-deep bg-sage font-semibold"
                    : "border-line bg-panel hover:border-ink"
                )}
              >
                <span aria-hidden className="w-5 shrink-0 text-xs text-muted">
                  {i + 1}
                </span>
                {t.nama}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
