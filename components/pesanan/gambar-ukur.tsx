import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

// Satu manekin untuk semua titik ukur. Yang berbeda hanya garis ukurnya dan
// bagian badan yang diperbesar, jadi menambah titik cukup menambah satu entri.

/** Separuh kiri siluet; separuh kanan dicerminkan. */
const SEPARUH =
  "M100 62 L91 62 L91 74 Q90 82 78 85 L64 89 Q55 92 52 104 L43 160 L33 224 Q28 236 32 246 Q37 250 40 240 L44 226 L56 164 L67 122 Q66 135 68 148 Q73 166 72 180 Q64 204 62 226 Q61 270 70 320 Q68 350 76 404 L70 416 L90 416 L88 404 Q95 350 92 320 Q97 280 99 242 L100 240";

const BINGKAI = {
  penuh: "-68 5 336 420",
  atas: "36 54 128 160",
  tengah: "36 106 128 160",
  bawah: "-4 172 208 260",
  gaun: "-54 58 300 375",
  duduk: "4 6 200 250",
  tangan: "6 180 64 80",
};

const garis = { fill: "none", vectorEffect: "non-scaling-stroke" } as const;
const ukur = { ...garis, className: "stroke-clay", strokeWidth: 2.5, strokeLinecap: "round" } as const;
const bantu = { ...garis, className: "stroke-clay", strokeWidth: 1.25, strokeDasharray: "3 3" } as const;
const kain = { ...garis, className: "stroke-line-dark", strokeWidth: 1.25, strokeDasharray: "4 3" } as const;

/** Garis lurus atau lengkung dengan titik di kedua ujungnya. */
function Jalur({ d, dari, ke }: { d: string; dari: [number, number]; ke: [number, number] }) {
  return (
    <>
      <path d={d} {...ukur} />
      {[dari, ke].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={2.6} className="fill-clay" />
      ))}
    </>
  );
}

const lurus = (dari: [number, number], ke: [number, number]) => (
  <Jalur d={`M${dari.join(" ")} L${ke.join(" ")}`} dari={dari} ke={ke} />
);

/** Pita melingkar: depan utuh, bagian yang di belakang badan putus-putus. */
function Lingkar({ x, y, rx, ry, putar = 0 }: { x: number; y: number; rx: number; ry: number; putar?: number }) {
  const ujung = `M${x - rx} ${y} A${rx} ${ry} 0 0`;
  return (
    <g transform={`rotate(${putar} ${x} ${y})`}>
      <path d={`${ujung} 1 ${x + rx} ${y}`} {...bantu} />
      <path d={`${ujung} 0 ${x + rx} ${y}`} {...ukur} />
    </g>
  );
}

type Gambar = { bingkai: keyof typeof BINGKAI; belakang?: boolean; tanda: ReactNode };

const GAMBAR: Record<string, Gambar> = {
  "Tinggi badan": {
    bingkai: "penuh",
    tanda: (
      <>
        <path d="M100 14 H176 M92 416 H176" {...bantu} />
        {lurus([176, 14], [176, 416])}
      </>
    ),
  },
  "Lingkar leher": { bingkai: "atas", tanda: <Lingkar x={100} y={72} rx={9.5} ry={3.5} /> },
  "Lebar bahu": {
    bingkai: "atas",
    belakang: true,
    tanda: <Jalur d="M57 93 Q100 86 143 93" dari={[57, 93]} ke={[143, 93]} />,
  },
  "Lebar muka": { bingkai: "atas", tanda: lurus([66, 106], [134, 106]) },
  "Lebar punggung": { bingkai: "atas", belakang: true, tanda: lurus([65, 110], [135, 110]) },
  "Tinggi dada": {
    bingkai: "atas",
    tanda: (
      <>
        <path d="M76 134 H124 M72 180 H128" {...bantu} />
        {lurus([100, 134], [100, 180])}
      </>
    ),
  },
  "Lingkar dada": { bingkai: "atas", tanda: <Lingkar x={100} y={132} rx={33} ry={7} /> },
  "Lingkar pinggang": { bingkai: "tengah", tanda: <Lingkar x={100} y={180} rx={28} ry={6} /> },
  "Lingkar pinggul": { bingkai: "tengah", tanda: <Lingkar x={100} y={226} rx={38} ry={7} /> },
  "Tinggi panggul": {
    bingkai: "tengah",
    tanda: (
      <>
        <path d="M72 180 H128 M62 226 H138" {...bantu} />
        <Jalur d="M72 180 Q64 204 62 226" dari={[72, 180]} ke={[62, 226]} />
      </>
    ),
  },
  "Panjang punggung": {
    bingkai: "atas",
    belakang: true,
    tanda: (
      <>
        <path d="M72 180 H128" {...bantu} />
        {lurus([100, 78], [100, 180])}
      </>
    ),
  },
  "Panjang badan": {
    bingkai: "gaun",
    tanda: (
      <>
        <path d="M62 226 H138" {...bantu} />
        {lurus([86, 83], [86, 226])}
      </>
    ),
  },
  "Panjang gaun": {
    bingkai: "gaun",
    tanda: (
      <>
        <path d="M72 180 Q56 230 48 372 H152 Q144 230 128 180" {...kain} />
        {lurus([86, 83], [86, 372])}
      </>
    ),
  },
  "Lingkar kerung lengan": { bingkai: "atas", tanda: <Lingkar x={61} y={106} rx={17} ry={6} putar={72} /> },
  "Panjang lengan": {
    bingkai: "gaun",
    tanda: <Jalur d="M54 95 L43 160 L33 224" dari={[54, 95]} ke={[33, 224]} />,
  },
  "Lingkar lengan atas": { bingkai: "atas", tanda: <Lingkar x={55.5} y={136} rx={8.5} ry={3.2} putar={10} /> },
  "Lingkar pergelangan tangan": { bingkai: "tangan", tanda: <Lingkar x={38.5} y={225} rx={6} ry={2.6} putar={8} /> },
  "Panjang rok": {
    bingkai: "bawah",
    tanda: (
      <>
        <path d="M72 180 Q60 204 58 226 L52 336 H148 L142 226 Q140 204 128 180 Z" {...kain} />
        <Jalur d="M72 180 Q60 204 58 226 L52 336" dari={[72, 180]} ke={[52, 336]} />
      </>
    ),
  },
  "Panjang celana": {
    bingkai: "bawah",
    tanda: <Jalur d="M72 180 Q64 204 62 226 Q61 270 70 320 Q68 350 76 404" dari={[72, 180]} ke={[76, 404]} />,
  },
  "Lingkar paha": { bingkai: "bawah", tanda: <Lingkar x={80} y={264} rx={18} ry={5.5} /> },
  "Lingkar lutut": { bingkai: "bawah", tanda: <Lingkar x={81} y={320} rx={11.5} ry={4} /> },
  "Lingkar kaki celana": {
    bingkai: "bawah",
    tanda: (
      <>
        <path d="M62 240 L66 396 M99 246 L96 396" {...kain} />
        <Lingkar x={81} y={396} rx={15} ry={4.5} />
      </>
    ),
  },
  "Tinggi pesak": { bingkai: "duduk", tanda: lurus([68, 128], [68, 184]) },
  "Lingkar pesak": {
    bingkai: "tengah",
    tanda: (
      <>
        <path d="M100 241 Q108 238 108 180" {...bantu} />
        <Jalur d="M96 180 Q95 232 100 241" dari={[96, 180]} ke={[100, 241]} />
      </>
    ),
  },
};

const badan = { className: "fill-beige-2 stroke-olive", strokeWidth: 1.25, vectorEffect: "non-scaling-stroke" } as const;

function Berdiri({ belakang }: { belakang?: boolean }) {
  return (
    <>
      <path d={SEPARUH} {...badan} />
      <path d={SEPARUH} transform="translate(200 0) scale(-1 1)" {...badan} />
      <ellipse cx={100} cy={39} rx={17} ry={24} {...badan} />
      {belakang ? (
        // Rambut dan garis punggung membedakan sisi belakang.
        <>
          <ellipse cx={100} cy={36} rx={17} ry={21} className="fill-line-dark" />
          <path d="M100 84 V214" {...garis} className="stroke-line-dark" strokeWidth={1} />
        </>
      ) : (
        <path d="M83 36 Q84 15 100 15 Q116 15 117 36 Q100 24 83 36" className="fill-line-dark" />
      )}
    </>
  );
}

function Duduk() {
  return (
    <>
      <path d="M34 186 H128 M44 186 V246 M118 186 V246 M38 186 V92" {...garis} className="stroke-line-dark" strokeWidth={3} />
      <path
        d="M66 58 L66 70 Q50 78 50 104 Q54 122 52 140 Q46 164 48 184 L142 184 L142 236 L166 236 Q168 228 156 226 L157 172 Q156 160 142 160 L88 158 Q86 142 86 128 Q92 104 84 80 L78 70 L78 58"
        {...badan}
      />
      <ellipse cx={74} cy={38} rx={17} ry={22} {...badan} />
      <path d="M91 32 Q86 14 72 15 Q55 18 57 40 Q60 54 66 56 Q66 36 91 32" className="fill-line-dark" />
    </>
  );
}

export const adaGambar = (nama: string) => nama in GAMBAR;

/**
 * Gambar letak pita meteran. Hiasan bagi pembaca layar, karena cara mengukurnya
 * selalu tertulis di sebelahnya.
 */
export function GambarUkur({ nama, className }: { nama: string; className?: string }) {
  const g = GAMBAR[nama];
  if (!g) return null;
  return (
    <span aria-hidden className={cn("relative block shrink-0 self-start overflow-hidden rounded-kartu bg-panel", className)}>
      <svg viewBox={BINGKAI[g.bingkai]} className="block aspect-[4/5] w-full">
        {g.bingkai === "duduk" ? <Duduk /> : <Berdiri belakang={g.belakang} />}
        {g.tanda}
      </svg>
      {g.belakang && (
        <span className="absolute inset-x-0 bottom-0 bg-panel/85 text-center text-[10px] leading-4 text-muted">
          belakang
        </span>
      )}
    </span>
  );
}
