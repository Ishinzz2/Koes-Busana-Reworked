import Link from "next/link";
import { TombolTautan } from "@/components/ui/tombol";

const lain = [
  ["Katalog", "Semua model yang bisa dipesan", "/katalog"],
  ["Layanan", "Pertanyaan umum dan kontak", "/layanan"],
  ["Pesanan saya", "Status produksi dan pembayaran", "/pesanan-saya"],
];

export function TidakDitemukan() {
  return (
    <div className="wadah py-12 md:py-24">
      <p className="eyebrow">Galat 404</p>
      <h1 className="judul-1 mt-3 max-w-xl">Halaman ini tidak ada di rak kami.</h1>
      <p className="mt-3 max-w-xl text-muted">
        Alamat yang dibuka mungkin sudah berubah atau salah ketik.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <TombolTautan href="/">Kembali ke beranda</TombolTautan>
        <TombolTautan href="/katalog" varian="garis">
          Lihat katalog
        </TombolTautan>
      </div>
      <ul className="mt-12 grid gap-4 md:grid-cols-3">
        {lain.map(([judul, teks, href]) => (
          <li key={href}>
            <Link
              href={href}
              className="block rounded-panel border border-line bg-panel p-5 hover:border-line-strong"
            >
              <span className="judul-4 block">{judul}</span>
              <span className="text-sm text-muted">{teks}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
