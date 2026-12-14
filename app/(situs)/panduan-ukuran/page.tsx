import type { Metadata } from "next";
import { KepalaHalaman } from "@/components/ui/halaman";
import { TombolTautan } from "@/components/ui/tombol";

export const metadata: Metadata = {
  title: "Panduan ukuran",
  description: "Cara mengukur badan untuk pesanan jahit: tujuh ukuran yang dipakai penjahit.",
};

const titik = [
  ["Lingkar dada", "96 cm", "Lingkarkan pita di bagian terbesar dada, sejajar lantai."],
  ["Lingkar pinggang", "82 cm", "Ukur di titik tersempit, biasanya sedikit di atas pusar."],
  ["Lingkar pinggul", "98 cm", "Lingkarkan di bagian terbesar pinggul, kaki rapat."],
  ["Panjang lengan", "60 cm", "Dari ujung bahu sampai pergelangan, lengan lurus ke bawah."],
  ["Lebar bahu", "44 cm", "Dari ujung bahu kiri ke kanan, melintasi punggung."],
  ["Panjang badan", "72 cm", "Dari titik bahu tertinggi sampai pinggul atau panjang yang diinginkan."],
  ["Panjang celana", "98 cm", "Dari pinggang sampai mata kaki, tanpa sepatu."],
];

export default function HalamanPanduan() {
  return (
    <div className="wadah py-8 md:py-16">
      <KepalaHalaman eyebrow="Panduan ukuran" judul="Cara mengukur badan">
        Tujuh ukuran yang dipakai penjahit. Ukur dengan pita meteran di atas pakaian yang pas, lalu catat
        dalam cm atau inci.
      </KepalaHalaman>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_20rem] lg:gap-16">
        <ol className="divide-y divide-line border-y border-line">
          {titik.map(([nama, contoh, cara], i) => (
            <li key={nama} className="grid grid-cols-[2.5rem_1fr_auto] gap-x-2 py-5">
              <span aria-hidden className="pt-0.5 text-sm font-semibold text-muted">
                0{i + 1}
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
