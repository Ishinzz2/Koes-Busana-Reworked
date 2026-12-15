"use client";

import { useId, type ReactNode } from "react";

/** Pilihan tunggal berbentuk kartu dengan radio asli di dalamnya. */
export function PilihanKartu<T extends string>({
  label,
  pilihan,
  nilai,
  onUbah,
}: {
  label: string;
  pilihan: { nilai: T; judul: ReactNode; teks?: ReactNode }[];
  nilai: T | null;
  onUbah: (nilai: T) => void;
}) {
  const nama = useId();
  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {pilihan.map((p) => (
          <label
            key={p.nilai}
            className="flex gap-3 rounded-kartu border border-line-strong bg-white p-4 has-checked:border-olive-deep has-checked:bg-sage has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-olive-deep"
          >
            <input
              type="radio"
              name={nama}
              value={p.nilai}
              checked={nilai === p.nilai}
              onChange={() => onUbah(p.nilai)}
              className="mt-1 size-4 shrink-0 accent-olive-deep outline-none"
            />
            <span>
              <span className="block font-semibold">{p.judul}</span>
              {p.teks && <span className="mt-0.5 block text-sm text-muted">{p.teks}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
