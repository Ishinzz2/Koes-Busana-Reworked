import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Motif pita meteran: 30 garis, yang panjang setiap lima. */
export function Penggaris({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 240 8"
      className={cn("h-2 w-60 text-line-strong", className)}
      stroke="currentColor"
    >
      <path d="M0 7.5H240" />
      {Array.from({ length: 31 }, (_, i) => (
        <path key={i} d={`M${i * 7.98 + 0.3} 7.5V${i % 10 === 0 ? 0 : i % 5 === 0 ? 3 : 5}`} />
      ))}
    </svg>
  );
}

export function Remah({ jejak }: { jejak: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Jejak halaman" className="mb-6 hidden text-sm text-muted md:block">
      <ol className="flex flex-wrap gap-2">
        {jejak.map(({ label, href }, i) => (
          <li key={label} className="flex gap-2">
            {i > 0 && <span aria-hidden>/</span>}
            {href ? (
              <Link href={href} className="hover:text-ink hover:underline">
                {label}
              </Link>
            ) : (
              <span aria-current="page" className="font-semibold text-ink">
                {label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function KepalaHalaman({
  eyebrow,
  judul,
  children,
  aksi,
}: {
  eyebrow?: string;
  judul: ReactNode;
  children?: ReactNode;
  aksi?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-6 md:mb-10">
      <div className="max-w-2xl">
        {eyebrow && (
          <>
            <p className="eyebrow">{eyebrow}</p>
            <Penggaris className="mt-3 mb-3" />
          </>
        )}
        <h1 className="judul-1">{judul}</h1>
        {children && <div className="mt-3 text-muted">{children}</div>}
      </div>
      {aksi && <div className="flex flex-wrap gap-3">{aksi}</div>}
    </header>
  );
}

const nadaPesan = {
  info: "border-line bg-linen text-ink",
  sukses: "border-olive/40 bg-sage text-olive-deep",
  galat: "border-clay/40 bg-clay-soft text-clay-deep",
};

/** Pesan hasil tindakan. Galat dibacakan segera oleh pembaca layar. */
export function Pesan({
  nada = "info",
  judul,
  children,
  className,
}: {
  nada?: keyof typeof nadaPesan;
  judul?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={nada === "galat" ? "alert" : "status"}
      className={cn("rounded-kartu border px-4 py-3 text-sm leading-6", nadaPesan[nada], className)}
    >
      {judul && <p className="font-semibold">{judul}</p>}
      {children}
    </div>
  );
}

export function Kosong({
  judul,
  children,
  aksi,
}: {
  judul: string;
  children?: ReactNode;
  aksi?: ReactNode;
}) {
  return (
    <div className="rounded-panel border border-line bg-panel px-6 py-12 text-center">
      <h2 className="judul-3">{judul}</h2>
      {children && <p className="mx-auto mt-2 max-w-md text-muted">{children}</p>}
      {aksi && <div className="mt-6 flex flex-wrap justify-center gap-3">{aksi}</div>}
    </div>
  );
}
