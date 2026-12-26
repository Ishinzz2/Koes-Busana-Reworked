"use client";

import { useId } from "react";
import { WARNA } from "@/lib/warna";

/** Pilihan warna dengan bulatan contoh; pasangan dari `PilihUkuran`. */
export function PilihWarna({
  pilihan,
  nilai,
  onUbah,
}: {
  pilihan: string[];
  nilai: string | null;
  onUbah: (nilai: string) => void;
}) {
  const nama = useId();
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">
        Warna: <span className="font-normal">{nilai}</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {pilihan.map((w) => (
          <label
            key={w}
            className="flex h-11 items-center gap-2 rounded-tombol border border-line-strong bg-white px-3 text-sm has-checked:border-olive-deep has-checked:bg-olive-deep has-checked:font-semibold has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-olive-deep"
          >
            <input
              type="radio"
              name={nama}
              value={w}
              checked={nilai === w}
              onChange={() => onUbah(w)}
              className="sr-only"
            />
            <span
              aria-hidden
              className="size-4 rounded-full border border-line-strong"
              style={{ backgroundColor: WARNA.find((x) => x.nama === w)?.hex }}
            />
            {w}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
