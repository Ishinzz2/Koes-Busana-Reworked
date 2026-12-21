import { cn } from "@/lib/cn";
import type { BarisTabelUkuran } from "@/lib/ukuran";

/** Angka badan (cm) tiap ukuran S/M/L. Ukuran terpilih disorot. */
export function TabelUkuran({ tabel, terpilih }: { tabel: BarisTabelUkuran[]; terpilih?: string | null }) {
  const isi = tabel.filter((b) => b.angka.length > 0);
  if (isi.length === 0) return null;
  const titik = [...new Set(isi.flatMap((b) => b.angka.map((a) => a.namaUkuran)))];
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <caption className="sr-only">Angka badan tiap ukuran dalam sentimeter</caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="py-2 pr-3 text-left font-semibold">
              Badan (cm)
            </th>
            {isi.map((b) => (
              <th
                key={b.ukuran}
                scope="col"
                className={cn("px-2 py-2 text-center font-semibold", b.ukuran === terpilih && "bg-sage")}
              >
                {b.ukuran}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {titik.map((t) => (
            <tr key={t}>
              <th scope="row" className="py-2 pr-3 text-left font-normal whitespace-nowrap text-muted">
                {t}
              </th>
              {isi.map((b) => (
                <td
                  key={b.ukuran}
                  className={cn(
                    "px-2 py-2 text-center tabular-nums",
                    b.ukuran === terpilih && "bg-sage font-semibold"
                  )}
                >
                  {b.angka.find((a) => a.namaUkuran === t)?.nilai.toLocaleString("id-ID") ?? "-"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
