import type { Metadata } from "next";
import { ArrowUpRight, MapPin } from "lucide-react";
import { AjakanAkhir } from "@/components/situs/bagian";
import { TombolWa } from "@/components/situs/tautan-wa";
import { KepalaHalaman } from "@/components/ui/halaman";
import { Baris, JudulKartu, Kartu } from "@/components/ui/kartu";
import { TombolLuar } from "@/components/ui/tombol";
import { ambilPengaturan } from "@/lib/pengaturan-server";
import { formatNomorWa, siteName } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { toko } = await ambilPengaturan();
  return {
    title: "Lokasi toko",
    description: `Kunjungi workshop Koes Busana di ${toko.alamat}. Buka ${toko.jam}.`,
  };
}

export default async function HalamanLokasi() {
  const { toko, whatsapp, petaTautan, petaSemat } = await ambilPengaturan();
  return (
    <div className="wadah py-8 md:py-16">
      <KepalaHalaman eyebrow="Lokasi toko" judul="Kunjungi workshop kami">
        Datang untuk mengukur badan, memilih bahan, atau mengambil pesanan.
      </KepalaHalaman>
      <div className="grid gap-6 lg:grid-cols-2">
        <Kartu className="order-2 md:p-8 lg:order-1">
          <JudulKartu>Alamat dan jam</JudulKartu>
          <dl>
            <Baris label="Alamat">{toko.alamatLengkap}</Baris>
            <Baris label="Jam kunjungan">{toko.jam}</Baris>
            {whatsapp && <Baris label="WhatsApp">{formatNomorWa(whatsapp)}</Baris>}
          </dl>
          <p className="mt-3 text-sm text-muted">
            Sebaiknya kabari kami lewat WhatsApp sebelum datang supaya ada yang menemani mengukur.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <TombolLuar href={petaTautan}>Lihat rute</TombolLuar>
            <TombolWa pesan="Halo Koes Busana, saya ingin datang ke toko." />
          </div>
        </Kartu>

        {/* Peta tersemat: satu klik di kartu bawah membuka titiknya di Google Maps. */}
        <div className="relative order-1 min-h-72 overflow-hidden rounded-panel border border-line bg-beige-3 lg:order-2 lg:min-h-120">
          <iframe
            title={`Peta lokasi ${siteName} di ${toko.alamat}`}
            src={petaSemat}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            className="absolute inset-0 size-full border-0"
          />
          <a
            href={petaTautan}
            target="_blank"
            rel="noopener noreferrer"
            className="group absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-kartu border border-line bg-panel/95 p-3 transition-colors hover:border-line-strong hover:bg-panel md:inset-x-4 md:bottom-4 md:p-4"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-olive-deep text-paper">
              <MapPin aria-hidden className="size-5" strokeWidth={1.75} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-ink">{toko.alamat}</span>
              <span className="hidden truncate text-sm text-muted sm:block">
                {toko.alamatLengkap}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-olive-deep group-hover:underline">
              Buka peta
              <ArrowUpRight aria-hidden className="size-4" />
            </span>
          </a>
        </div>
      </div>
      <div className="mt-12 md:mt-20">
        <AjakanAkhir judul="Belum bisa berkunjung?">
          Pesan dari katalog atau jahit custom secara online, lalu pantau prosesnya dari akunmu.
        </AjakanAkhir>
      </div>
    </div>
  );
}
