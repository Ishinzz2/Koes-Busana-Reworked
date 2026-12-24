import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import { PanduanUkur } from "@/components/situs/panduan-ukur";
import { TombolKembali } from "@/components/situs/tombol-kembali";
import { KepalaHalaman } from "@/components/ui/halaman";
import { TombolTautan } from "@/components/ui/tombol";

export const metadata: Metadata = {
  title: "Panduan ukuran",
  description: "Cara mengukur badan untuk pesanan jahit: titik ukur yang dipakai penjahit.",
};

const PERSIAPAN = [
  "Siapkan pita meteran, kertas, dan pensil.",
  "Jangan menarik pita terlalu kencang.",
  "Minta bantuan orang lain untuk dada dan bahu supaya pita tidak miring.",
  "Tulis satuannya: 96 cm, bukan hanya 96.",
];

export default function HalamanPanduan() {
  return (
    <div className="wadah py-8 md:py-12">
      {/* Di layar kecil tombol ini sudah ada di header. */}
      <TombolKembali
        href="/katalog"
        className="mb-4 hidden min-h-11 items-center gap-1 text-sm font-semibold hover:underline lg:inline-flex"
      >
        <ChevronLeft aria-hidden className="size-4" />
        Kembali
      </TombolKembali>
      <KepalaHalaman eyebrow="Panduan ukuran" judul="Cara mengukur badan">
        Pilih pakaian yang akan dijahit, lalu ikuti titik ukurnya satu per satu. Ukur di atas pakaian yang pas.
      </KepalaHalaman>
      <PanduanUkur />
      <aside className="mt-8 rounded-panel bg-linen p-5 text-sm md:p-6">
        <h2 className="judul-4">Sebelum mengukur</h2>
        <ul className="mt-2 grid list-disc gap-x-10 gap-y-1 pl-5 md:grid-cols-2">
          {PERSIAPAN.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-3">
          <TombolTautan href="/profil-ukuran">Simpan ke profil ukuran</TombolTautan>
          <TombolTautan href="/pesanan" varian="garis">
            Mulai pemesanan
          </TombolTautan>
        </div>
      </aside>
    </div>
  );
}
