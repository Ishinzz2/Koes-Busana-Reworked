import type { Metadata } from "next";
import { TITIK_UKUR } from "@/lib/ukuran";
import { KepalaHalaman } from "@/components/ui/halaman";
import { TombolTautan } from "@/components/ui/tombol";

export const metadata: Metadata = {
  title: "Panduan ukuran",
  description: "Cara mengukur badan untuk pesanan jahit: titik ukur yang dipakai penjahit.",
};

export default function HalamanPanduan() {
  return (
    <div className="wadah py-8 md:py-16">
      <KepalaHalaman eyebrow="Panduan ukuran" judul="Cara mengukur badan">
        {TITIK_UKUR.length} titik ukur yang dipakai penjahit. Ukur dengan pita meteran di atas pakaian yang pas, lalu catat
        dalam cm atau inci.
      </KepalaHalaman>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_20rem] lg:gap-16">
        <ol className="divide-y divide-line border-y border-line">
          {TITIK_UKUR.map(({ nama, contoh, cara }, i) => (
            <li key={nama} className="grid grid-cols-[2.5rem_1fr_auto] gap-x-2 py-5">
              <span aria-hidden className="pt-0.5 text-sm font-semibold text-muted">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h2 className="judul-4">{nama}</h2>
                <p className="mt-1 text-muted">{cara}</p>
              </div>
              <p className="pt-0.5 text-sm text-muted">mis. {contoh}</p>
            </li>
          ))}
        </ol>
        <aside className="rounded-panel bg-linen p-6 text-sm">
          <h2 className="judul-4">Sebelum mengukur</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>Siapkan pita meteran, kertas, dan pensil.</li>
            <li>Jangan menarik pita terlalu kencang.</li>
            <li>Minta bantuan orang lain untuk dada dan bahu supaya pita tidak miring.</li>
            <li>Tulis satuannya: 96 cm, bukan hanya 96.</li>
          </ul>
          <div className="mt-6 grid gap-2">
            <TombolTautan href="/profil-ukuran">Simpan ke profil ukuran</TombolTautan>
            <TombolTautan href="/pesanan" varian="garis">
              Mulai pemesanan
            </TombolTautan>
          </div>
        </aside>
      </div>
    </div>
  );
}
