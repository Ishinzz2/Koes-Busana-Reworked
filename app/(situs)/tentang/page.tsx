import type { Metadata } from "next";
import Image from "next/image";
import { AjakanAkhir, KartuKategori, KepalaBagian, Langkah } from "@/components/situs/bagian";
import { KepalaHalaman } from "@/components/ui/halaman";
import { ambilKategori } from "@/lib/katalog";

export const metadata: Metadata = {
  title: "Tentang kami",
  description: "Koes Busana adalah UMKM penjahit di Pasarkemis, Tangerang.",
};
export const revalidate = 60;

export default async function HalamanTentang() {
  const kategori = await ambilKategori();
  return (
    <>
      <div className="wadah grid items-center gap-8 py-8 md:py-16 lg:grid-cols-2 lg:gap-16">
        <KepalaHalaman eyebrow="Tentang kami" judul="Penjahit lokal, jahitan yang dipesan.">
          Koes Busana adalah UMKM penjahit di Pasarkemis, Tangerang: katalog busana dan jahit custom
          untuk kebutuhan sehari-hari, seragam, dan acara.
        </KepalaHalaman>
        <div className="relative aspect-4/3 overflow-hidden rounded-panel bg-beige-3">
          <Image
            src="/img/hero-home.webp"
            alt="Ruang kerja Koes Busana dengan rak busana di dekat jendela"
            fill
            preload
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover object-[75%_center]"
          />
        </div>
      </div>
      <div className="wadah pb-12 md:pb-20">
        <KepalaBagian eyebrow="Koleksi" judul="Yang kami jahit" href="/katalog" />
        <KartuKategori kategori={kategori} />
      </div>
      <section className="border-y border-line bg-panel">
        <div className="wadah py-12 md:py-20">
          <h2 className="judul-2 mb-8">Cara kami bekerja</h2>
          <Langkah
            isi={[
              {
                judul: "Diukur, bukan ditebak",
                teks: "Setiap pesanan memakai ukuran badan yang dicatat per pemakai, bukan sekadar ukuran standar.",
              },
              {
                judul: "Harga disepakati lebih dulu",
                teks: "Harga final dan detail pengerjaan ditetapkan sebelum kain dipotong.",
              },
              {
                judul: "Status bisa dipantau",
                teks: "Setiap perubahan tahap tercatat dan terlihat dari halaman pesanan.",
              },
            ]}
          />
        </div>
      </section>
      <div className="wadah py-12 md:py-20">
        <AjakanAkhir judul="Ingin menjahitkan sesuatu?">
          Mulai dari katalog, atau ceritakan model yang kamu bayangkan lewat WhatsApp.
        </AjakanAkhir>
      </div>
    </>
  );
}
