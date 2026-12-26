import type { Metadata } from "next";
import { AjakanAkhir, KartuKategori, KepalaBagian, Langkah } from "@/components/situs/bagian";
import { Penggaris } from "@/components/ui/halaman";
import { ambilKategori, ambilSemuaProduk, fotoKategori } from "@/lib/katalog";
import type { Pengaturan } from "@/lib/pengaturan";
import { ambilPengaturan } from "@/lib/pengaturan-server";

export const metadata: Metadata = {
  title: "Tentang kami",
  description: "Koes Busana adalah UMKM penjahit di Ciledug, Kota Tangerang.",
};
export const revalidate = 300;

/** Fakta toko, tanpa gambar: cukup teks seperti halaman brand busana. */
const faktaDari = ({ toko, dpPersen }: Pengaturan) => [
  { label: "Lokasi", nilai: `${toko.alamat}, Indonesia` },
  { label: "Jam buka", nilai: toko.jam },
  { label: "Pengerjaan", nilai: "3–7 hari setelah harga dan detail disepakati" },
  { label: "Pembayaran", nilai: `DP ${dpPersen}% untuk mulai produksi, sisanya sebelum serah terima` },
];

const kerjakan = [
  { judul: "Busana harian", teks: "Kemeja, celana, dress, dan jaket yang dipakai berulang." },
  { judul: "Seragam", teks: "Sekolah, kantor, dan komunitas. Dari desainmu sendiri atau model katalog." },
  { judul: "Busana acara", teks: "Setelan formal dan model pesanan untuk satu kesempatan." },
  { judul: "Jahit dari referensi", teks: "Foto, sketsa, atau contoh baju lama yang ingin ditiru." },
];

export default async function HalamanTentang() {
  const [kategori, produk, pengaturan] = await Promise.all([
    ambilKategori(),
    ambilSemuaProduk(),
    ambilPengaturan(),
  ]);
  const { toko } = pengaturan;
  const fakta = faktaDari(pengaturan);
  return (
    <>
      <div className="wadah py-8 md:py-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-end lg:gap-16">
          <div>
            <p className="eyebrow">Tentang kami</p>
            <Penggaris className="mt-3 mb-4" />
            <h1 className="judul-hero">Penjahit lokal, jahitan yang dipesan.</h1>
            <div className="mt-6 max-w-2xl text-lg leading-8 text-muted">
              <p>
                Koes Busana adalah UMKM penjahit di Ciledug, Kota Tangerang: katalog busana dan jahit
                custom untuk kebutuhan sehari-hari, seragam, dan acara.
              </p>
              <p className="mt-4">
                Semua pesanan dikerjakan satu per satu di tempat kami, dari ukuran yang dicatat
                langsung dari badan pemakainya.
              </p>
            </div>
          </div>
          <dl className="grid gap-4 border-line text-sm sm:grid-cols-2 lg:grid-cols-1 lg:border-l lg:pl-8">
            {fakta.map(({ label, nilai }) => (
              <div key={label}>
                <dt className="eyebrow">{label}</dt>
                <dd className="mt-1 text-ink">{nilai}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="wadah border-t border-line py-12 md:py-20">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-16">
          <div>
            <p className="eyebrow">Filosofi</p>
            <Penggaris className="mt-3 mb-4" />
            <h2 className="judul-1 mt-0">Satu badan, satu pola.</h2>
            <div className="mt-6 max-w-2xl space-y-4 text-lg leading-8 text-muted">
              <p className="first-letter:float-left first-letter:mt-1 first-letter:mr-3 first-letter:font-serif first-letter:text-[3.5rem] first-letter:leading-[0.8] first-letter:font-semibold first-letter:text-olive-deep">
                Busana yang enak dipakai jarang lahir dari ukuran standar. Karena itu setiap pesanan
                dimulai dari ukuran badan yang dicatat per pemakai — lingkar dada, pinggang, panggul,
                panjang lengan, dan panjang badan — lalu dipakai sebagai dasar pola.
              </p>
              <p>
                Modelnya boleh dari katalog, boleh juga dari foto atau cerita yang kamu bawa. Bahan,
                detail jahitan, harga, dan target selesai disepakati lebih dulu, baru kain dipotong.
              </p>
            </div>
          </div>
          <div className="rounded-panel bg-linen p-6 md:p-8">
            <h3 className="judul-3">Yang kami kerjakan</h3>
            <dl className="mt-5 divide-y divide-line border-t border-line text-sm">
              {kerjakan.map(({ judul, teks }) => (
                <div key={judul} className="py-3 first:pt-4">
                  <dt className="font-semibold text-ink">{judul}</dt>
                  <dd className="mt-0.5 text-muted">{teks}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      <section className="permukaan-gelap bg-olive-deep text-paper">
        <div className="wadah py-14 md:py-20">
          <p className="eyebrow text-on-dark">Prinsip</p>
          <Penggaris className="mt-3 mb-4 text-line-dark" />
          <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-end lg:gap-16">
            <blockquote>
              <p className="font-serif text-[1.75rem] leading-[1.25] font-semibold tracking-[-0.015em] text-balance md:text-[2.5rem] md:leading-[1.2]">
                Jahitan yang baik tidak selalu terlihat dari luar. Ia terasa saat dipakai.
              </p>
            </blockquote>
            <div className="border-t border-current/25 pt-4 text-on-dark lg:border-t-0 lg:border-l lg:border-solid lg:pt-0 lg:pl-8">
              <p>
                Kami memilih bahan yang nyaman, menjahit dengan ukuran yang tepat, dan mencatat
                setiap tahap supaya kamu tahu pesananmu sedang di mana.
              </p>
              <p className="mt-4 text-sm font-semibold text-paper">Koes Busana · {toko.alamat}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="wadah py-12 md:py-20">
        <KepalaBagian eyebrow="Koleksi" judul="Yang kami jahit" href="/katalog" />
        <KartuKategori kategori={kategori} foto={fotoKategori(kategori, produk)} />
      </div>

      <section className="border-y border-line bg-panel">
        <div className="wadah py-12 md:py-20">
          <div className="mb-8 max-w-lg">
            <p className="eyebrow">Proses</p>
            <Penggaris className="mt-3 mb-4" />
            <h2 className="judul-2">Cara kami bekerja</h2>
            <p className="mt-2 text-muted">
              Tiga hal yang selalu sama di setiap pesanan, dari ukuran sampai serah terima.
            </p>
          </div>
          <Langkah
            isi={[
              {
                judul: "Diukur, bukan ditebak",
                teks: "Setiap pesanan memakai ukuran badan yang dicatat per pemakai, bukan sekadar ukuran standar.",
              },
              {
                judul: "Harga disepakati lebih dulu",
                teks: "Harga dan detail pengerjaan jelas sebelum kain dipotong.",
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
