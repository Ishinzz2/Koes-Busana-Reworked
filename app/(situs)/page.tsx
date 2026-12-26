import Link from "next/link";
import { KartuKategori, KepalaBagian, Langkah } from "@/components/situs/bagian";
import { KisiProduk } from "@/components/situs/kartu-produk";
import { LatarHero } from "@/components/situs/latar-hero";
import { TombolWa } from "@/components/situs/tautan-wa";
import { VideoProduk } from "@/components/situs/video-produk";
import { TombolTautan } from "@/components/ui/tombol";
import { ambilLatarBeranda } from "@/lib/beranda";
import { ambilKategori, ambilSemuaProduk, fotoKategori } from "@/lib/katalog";
import { ambilPengaturan } from "@/lib/pengaturan-server";

export const revalidate = 60;

export default async function Beranda() {
  const [kategori, produk, { dpPersen }, latar] = await Promise.all([
    ambilKategori(),
    ambilSemuaProduk(),
    ambilPengaturan(),
    ambilLatarBeranda(),
  ]);

  const berVideo = produk.find((p) => p.video);

  return (
    <>
      {/* Tinggi mengikuti layar tanpa header, dengan sedikit bagian berikutnya mengintip di bawah. */}
      <section className="permukaan-gelap relative isolate flex min-h-[min(46rem,calc(100svh-6.5rem))] items-end bg-ink text-paper lg:min-h-[clamp(34rem,calc(100svh-8rem),52rem)] lg:items-center">
        <LatarHero {...latar} />
        <div className="wadah relative pt-56 pb-16 md:pb-20 lg:py-20">
          <div className="muncul-berurutan max-w-[40rem]">
            <p className="flex items-center gap-3 text-sm text-paper/85 before:h-px before:w-7 before:bg-current">
              Busana pilihan, sentuhan personal
            </p>
            <h1 className="judul-sampul mt-4 lg:mt-6">Temukan busana yang pas untuk setiap cerita.</h1>
            <p className="mt-4 max-w-lg text-paper/85 md:text-lg lg:mt-6">
              Koes Busana melayani jahit custom dengan hasil rapi dan harga yang disepakati lebih dulu.
              Pilih model, siapkan ukuran, dan pesan langsung dari situs ini.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 lg:mt-9">
              <TombolTautan href="/pesanan" varian="terang" className="min-h-12 px-6">
                Mulai pemesanan
              </TombolTautan>
              <Link
                href="/katalog"
                className="flex min-h-12 items-center text-sm font-semibold underline decoration-paper/50 underline-offset-8 transition-colors hover:decoration-paper"
              >
                Lihat katalog
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="wadah py-10 md:py-20">
        <KepalaBagian eyebrow="Kategori" judul="Belanja berdasarkan kategori" href="/katalog">
          Temukan model yang sesuai kebutuhanmu dari kategori yang tersedia di Koes Busana.
        </KepalaBagian>
        <KartuKategori kategori={kategori} foto={fotoKategori(kategori, produk)} />
      </section>

      <section className="bg-panel">
        <div className="wadah py-10 md:py-20">
          <KepalaBagian eyebrow="Katalog" judul="Koleksi terbaru" href="/katalog">
            Model pilihan yang siap dipesan, lengkap dengan harga dan pilihan ukuran.
          </KepalaBagian>
          <KisiProduk produk={produk.slice(0, 4)} />
        </div>
      </section>

      {berVideo?.video && (
        <section className="bg-linen">
          <div className="wadah grid items-center gap-8 py-12 md:py-24 lg:grid-cols-[2fr_3fr]">
            <div>
              <p className="eyebrow">Di balik jahitan</p>
              <h2 className="judul-1 mt-3">Lihat bagaimana busanamu dijahit</h2>
              <p className="mt-3 text-muted">
                {berVideo.name}, dari meja potong sampai kancing terakhir. Diputar tanpa suara.
              </p>
              <TombolTautan href={`/katalog/${berVideo.slug}`} varian="garis" className="mt-6">
                Lihat produk di video
              </TombolTautan>
            </div>
            <VideoProduk
              video={berVideo.video}
              poster={berVideo.foto[0]}
              nama={berVideo.name}
              className="aspect-video w-full rounded-panel bg-ink object-cover"
            />
          </div>
        </section>
      )}

      <section className="permukaan-gelap bg-olive-deep text-paper">
        <div className="wadah py-12 md:py-20">
          <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-xl">
              <p className="eyebrow text-on-dark">Jahit custom</p>
              <h2 className="judul-2 mt-3">Siap membuat pesanan custom?</h2>
              <p className="mt-2 text-on-dark">
                Mulai dari memilih kebutuhan, lalu kirim ukuranmu. Kami bantu wujudkan model yang kamu
                inginkan.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <TombolTautan href="/desain-custom" varian="terang">
                Kirim desainmu
              </TombolTautan>
              <TombolWa
                varian="garisTerang"
                pesan="Halo Koes Busana, saya ingin konsultasi jahit custom."
              >
                Konsultasi WhatsApp
              </TombolWa>
            </div>
          </div>
          <Langkah
            isi={[
              {
                judul: "Pilih atau kirim desain",
                teks: "Pilih model dari katalog, atau kirim foto referensi untuk dibuatkan dari desainmu sendiri.",
              },
              {
                judul: "Kirim ukuran",
                teks: "Isi ukuran badan dalam cm atau inci. Ukuran disimpan agar pesanan berikutnya lebih cepat.",
              },
              {
                judul: "Konfirmasi dan jahit",
                teks: `Harga dan DP ${dpPersen}% disepakati lebih dulu, lalu status produksi bisa dipantau dari akun.`,
              },
            ]}
          />
        </div>
      </section>
    </>
  );
}
