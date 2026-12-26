import { TombolWa } from "@/components/situs/tautan-wa";
import { TombolTautan } from "@/components/ui/tombol";
import { Langkah } from "./bagian";

export const TAUTAN_SERAGAM = "/desain-custom?jenis=seragam";

/** Judul daftar model di halaman Seragam, tujuan tombol "Pilih dari katalog". */
export const ID_KATALOG_SERAGAM = "model-seragam";

/** Ajakan utama di halaman Seragam: kebanyakan pemesan membawa desainnya sendiri. */
export function AjakanSeragam() {
  return (
    <section
      aria-labelledby="judul-seragam-custom"
      className="permukaan-gelap mb-12 rounded-panel bg-olive-deep p-5 text-paper md:mb-16 md:p-10"
    >
      <div className="mb-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="max-w-xl">
          <p className="eyebrow text-on-dark">Desain custom</p>
          <h2 id="judul-seragam-custom" className="judul-2 mt-3">
            Kirim desain seragammu, kami yang menjahit
          </h2>
          <p className="mt-2 text-on-dark">
            Gambar, foto contoh, atau logo sudah cukup untuk mulai. Belum ada yang perlu dibayar sampai harganya
            kamu setujui.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <TombolTautan href={TAUTAN_SERAGAM} varian="terang">
            Kirim desain seragam
          </TombolTautan>
          <TombolTautan href={`#${ID_KATALOG_SERAGAM}`} varian="garisTerang">
            Pilih dari katalog
          </TombolTautan>
          <TombolWa varian="garisTerang" pesan="Halo Koes Busana, saya ingin memesan seragam dengan desain sendiri.">
            Konsultasi WhatsApp
          </TombolWa>
        </div>
      </div>
      <Langkah
        isi={[
          {
            judul: "Kirim desain",
            teks: "Unggah gambar atau foto contoh, lalu ceritakan warna, bahan, dan letak logonya.",
          },
          {
            judul: "Isi jumlah per ukuran",
            teks: "Tulis berapa potong untuk S sampai XXL, atau atur jadwal untuk diukur di tempat jahit.",
          },
          {
            judul: "Setujui harganya",
            teks: "Harga dan target selesai mengikuti bahan, kerumitan, dan jumlah. Jahitan dimulai setelah kamu setuju.",
          },
        ]}
      />
    </section>
  );
}
