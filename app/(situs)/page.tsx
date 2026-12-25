import Image from "next/image";
import { KartuKategori, KepalaBagian, Langkah } from "@/components/situs/bagian";
import { KisiProduk } from "@/components/situs/kartu-produk";
import { TombolWa } from "@/components/situs/tautan-wa";
import { VideoProduk } from "@/components/situs/video-produk";
import { TombolTautan } from "@/components/ui/tombol";
import { ambilKategori, ambilSemuaProduk } from "@/lib/katalog";
import { ambilPengaturan } from "@/lib/pengaturan-server";

export const revalidate = 60;

export default async function Beranda() {
  const [kategori, produk, { dpPersen }] = await Promise.all([
    ambilKategori(),
    ambilSemuaProduk(),
    ambilPengaturan(),
  ]);
  const berVideo = produk.find((p) => p.video);

  return (
    <>
      <section className="permukaan-gelap bg-ink text-paper lg:grid lg:grid-cols-2">
        <div className="flex items-center px-5 pt-10 pb-6 md:px-8 lg:min-h-140 lg:justify-end lg:py-16">
          <div className="w-full lg:max-w-[38rem] lg:pr-10">
            <p className="flex items-center gap-3 text-sm text-on-dark before:hidden before:h-px before:w-7 before:bg-current lg:before:block">
              Busana pilihan, sentuhan personal
            </p>
            <h1 className="judul-hero mt-4 lg:mt-6">Temukan busana yang pas untuk setiap cerita.</h1>
            <p className="mt-4 max-w-lg text-on-dark lg:mt-6">
              Koes Busana melayani jahit custom dengan hasil rapi dan harga yang disepakati lebih dulu.
              Pilih model, siapkan ukuran, dan pesan langsung dari situs ini.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 lg:mt-8">
              <TombolTautan href="/pesanan" varian="terang">
                Mulai pemesanan
              </TombolTautan>
              <TombolTautan href="/katalog" varian="garisTerang">
                Lihat katalog
              </TombolTautan>
            </div>
          </div>
        </div>
        <div className="relative mx-5 h-56 overflow-hidden rounded-t-kartu md:mx-8 md:h-80 lg:mx-0 lg:h-auto lg:rounded-none">
          <Image
            src="/img/hero-home.webp"
            alt="Ruang kerja Koes Busana dengan rak busana di dekat jendela"
            fill
            preload
            fetchPriority="high"
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover object-[75%_center]"
          />
        </div>
      </section>

      <section className="wadah py-10 md:py-20">
        <KepalaBagian eyebrow="Kategori" judul="Belanja berdasarkan kategori" href="/katalog">
          Temukan model yang sesuai kebutuhanmu dari kategori yang tersedia di Koes Busana.
        </KepalaBagian>
        <KartuKategori kategori={kategori} />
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
