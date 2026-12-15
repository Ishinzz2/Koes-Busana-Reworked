"use client";

import { useId } from "react";

export function PilihUkuran({
  pilihan,
  nilai,
  onUbah,
  label = "Pilih ukuran",
}: {
  pilihan: string[];
  nilai: string | null;
  onUbah: (nilai: string) => void;
  label?: string;
}) {
  const nama = useId();
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {pilihan.map((u) => (
          <label
            key={u}
            className="grid h-11 min-w-12 place-items-center rounded-tombol border border-line-strong bg-white px-3 text-sm has-checked:border-olive-deep has-checked:bg-olive-deep has-checked:font-semibold has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-olive-deep"
          >
            <input
              type="radio"
              name={nama}
              value={u}
              checked={nilai === u}
              onChange={() => onUbah(u)}
              className="sr-only"
            />
            {u}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
