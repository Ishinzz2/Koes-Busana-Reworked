"use client";

import { useState, type ComponentProps } from "react";
import { Isian } from "./isian";

export function IsianSandi({ className, ...sisa }: ComponentProps<typeof Isian>) {
  const [lihat, setLihat] = useState(false);
  return (
    <div className={className}>
      <div className="relative">
        <Isian type={lihat ? "text" : "password"} maxLength={200} {...sisa} />
        <button
          type="button"
          aria-pressed={lihat}
          onClick={() => setLihat(!lihat)}
          className="absolute -top-3 right-0 min-h-11 px-1 text-sm font-semibold text-olive-deep hover:underline"
        >
          {lihat ? "Sembunyikan" : "Lihat"}
          <span className="sr-only"> kata sandi</span>
        </button>
      </div>
    </div>
  );
}
