import type { Metadata } from "next";
import { MapPin } from "lucide-react";
import { AjakanAkhir } from "@/components/situs/bagian";
import { TombolWa } from "@/components/situs/tautan-wa";
import { KepalaHalaman } from "@/components/ui/halaman";
import { Baris, JudulKartu, Kartu } from "@/components/ui/kartu";
import { TombolLuar } from "@/components/ui/tombol";
import { formatNomorWa, siteName, toko, whatsappNumber } from "@/lib/site";

export const metadata: Metadata = {
  title: "Lokasi toko",
  description: `Kunjungi workshop Koes Busana di ${toko.alamat}. Buka ${toko.jam}.`,
};

const rute = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${siteName}, ${toko.alamatLengkap}`)}`;

export default function HalamanLokasi() {
  return (
    <div className="wadah py-8 md:py-16">
      <KepalaHalaman eyebrow="Lokasi toko" judul="Kunjungi workshop kami">
        Datang untuk mengukur badan, memilih bahan, atau mengambil pesanan.
      </KepalaHalaman>
      <div className="grid gap-6 lg:grid-cols-2">
        <Kartu className="md:p-8">
          <JudulKartu>Alamat dan jam</JudulKartu>
          <dl>
            <Baris label="Alamat">{toko.alamatLengkap}</Baris>
            <Baris label="Jam kunjungan">{toko.jam}</Baris>
            {whatsappNumber && <Baris label="WhatsApp">{formatNomorWa(whatsappNumber)}</Baris>}
          </dl>
          <p className="mt-3 text-sm text-muted">
            Sebaiknya kabari kami lewat WhatsApp sebelum datang supaya ada yang menemani mengukur.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <TombolLuar href={rute}>Lihat rute</TombolLuar>
            <TombolWa pesan="Halo Koes Busana, saya ingin datang ke toko." />
          </div>
        </Kartu>
        <a
          href={rute}
          target="_blank"
          rel="noopener noreferrer"
          className="grid min-h-72 place-items-center rounded-panel bg-sage p-8 text-center hover:bg-beige-4"
        >
          <span>
            <MapPin aria-hidden className="mx-auto size-8" strokeWidth={1.5} />
            <span className="judul-3 mt-3 block">{toko.alamat}</span>
            <span className="mt-1 block text-sm underline">Buka di Google Maps</span>
          </span>
        </a>
      </div>
      <div className="mt-12 md:mt-20">
        <AjakanAkhir judul="Belum bisa berkunjung?">
          Pesan dari katalog atau jahit custom secara online, lalu pantau prosesnya dari akunmu.
        </AjakanAkhir>
      </div>
    </div>
  );
}
