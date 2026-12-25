import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormProduk } from "@/components/situs/form-produk";
import { Galeri } from "@/components/situs/galeri";
import { KisiProduk } from "@/components/situs/kartu-produk";
import { TombolWa } from "@/components/situs/tautan-wa";
import { TombolWishlist } from "@/components/situs/tombol-wishlist";
import { Remah } from "@/components/ui/halaman";
import { Lencana } from "@/components/ui/lencana";
import { formatRupiah } from "@/lib/format";
import { ambilProduk, ambilProdukSerupa, ambilSemuaProduk } from "@/lib/katalog";
import { siteUrl } from "@/lib/site";
import { titikWajib } from "@/lib/ukuran";

export const revalidate = 60;

export async function generateStaticParams() {
  return (await ambilSemuaProduk()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/katalog/[slug]">): Promise<Metadata> {
  const produk = await ambilProduk((await params).slug);
  if (!produk) return {};
  return {
    title: produk.name,
    description: produk.description ?? undefined,
    alternates: { canonical: `/katalog/${produk.slug}` },
    openGraph: { images: produk.foto.slice(0, 1) },
  };
}

export default async function HalamanProduk({ params }: PageProps<"/katalog/[slug]">) {
  const produk = await ambilProduk((await params).slug);
  if (!produk) notFound();
  const { slug, name, kategori, jenis, price, sizes, tersedia } = produk;
  const ukuranWajib = titikWajib([produk.kelompokUkuran]);
  const serupa = await ambilProdukSerupa(produk);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description: produk.description,
    image: produk.foto.map((f) => new URL(f, siteUrl).toString()),
    ...(price && {
      offers: {
        "@type": "Offer",
        price,
        priceCurrency: "IDR",
        url: `${siteUrl}/katalog/${slug}`,
        availability: `https://schema.org/${tersedia ? "InStock" : "OutOfStock"}`,
      },
    }),
  };

  return (
    <div className="wadah py-4 md:py-12">
      <script
        type="application/ld+json"
        // "<" di-escape agar isi dari CMS tidak bisa menutup tag script.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Remah
        jejak={[
          { label: "Beranda", href: "/" },
          { label: "Katalog", href: "/katalog" },
          { label: name },
        ]}
      />
      <div className="grid gap-6 md:grid-cols-2 md:gap-10 lg:grid-cols-[17fr_13fr] lg:gap-20">
        <Galeri foto={produk.foto} nama={name} video={produk.video} />

        <div>
          <p className="flex items-center gap-3 text-sm text-muted">
            <span>
              {kategori && (
                <Link href={`/katalog?kategori=${kategori.slug}`} className="hover:underline">
                  {kategori.title}
                </Link>
              )}
              {jenis && ` · ${jenis}`}
            </span>
            {!tersedia && <Lencana nada="bata">Stok habis</Lencana>}
          </p>
          <h1 className="judul-1 mt-2">{name}</h1>
          {produk.description && <p className="mt-3 text-muted">{produk.description}</p>}

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              ["Bahan", produk.bahan],
              ["Warna", produk.warna.join(", ")],
              ["Ukuran", sizes.join(" · ")],
              ["Pengerjaan", produk.pengerjaan],
            ]
              .filter(([, isi]) => isi)
              .map(([label, isi]) => (
                <div key={label}>
                  <dt className="eyebrow">{label}</dt>
                  <dd className="mt-1 text-sm font-semibold">{isi}</dd>
                </div>
              ))}
          </dl>

          <div className="mt-6 rounded-panel border border-line bg-panel p-5 md:p-8">
            <p className="font-serif text-[1.75rem] leading-9 font-semibold">
              {price ? formatRupiah(price) : "Harga konsultasi"}
            </p>
            {tersedia ? (
              <>
                <p className="mt-1 border-b border-line pb-5 text-sm text-muted">
                  {price
                    ? "Harga ini yang kamu bayar, belum termasuk ongkos kirim."
                    : "Harga ditetapkan setelah kamu memesan dan detailnya kami periksa."}
                </p>
                <FormProduk slug={slug} nama={name} ukuran={sizes} tabel={produk.tabelUkuran} />
              </>
            ) : (
              <>
                <p className="mt-1 mb-5 text-sm text-muted">
                  Model ini sedang tidak dijual, tetapi bisa dijahit ulang. Hubungi kami untuk
                  ketersediaan kain dan perkiraan pengerjaan.
                </p>
                <div className="flex gap-3">
                  <TombolWa
                    varian="utama"
                    className="flex-1"
                    pesan={`Halo Koes Busana, apakah ${name} bisa dipesan lagi?`}
                  >
                    Tanyakan ketersediaan
                  </TombolWa>
                  <TombolWishlist slug={slug} nama={name} bentuk="kotak" />
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <section className="mt-12 grid gap-6 md:mt-20 md:grid-cols-[2fr_3fr] md:gap-20">
        <div>
          <h2 className="judul-3">Siapkan ukuranmu</h2>
          <p className="mt-3 text-muted">
            Pilih ukuran standar, isi ukuran badan sendiri, atau datang untuk diukur. Bila mengukur sendiri,
            semua titik ini wajib diisi supaya hasilnya pas.
          </p>
          <Link
            href="/panduan-ukuran"
            className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold underline"
          >
            Lihat cara mengukur
          </Link>
        </div>
        <div>
          <p className="text-sm text-muted">{ukuranWajib.length} ukuran, dalam cm atau inci</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {ukuranWajib.map((u) => (
              <li key={u} className="rounded-full border border-line bg-panel px-3 py-1.5 text-sm">
                {u}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {serupa.length > 0 && (
        <section aria-labelledby="judul-serupa" className="mt-12 md:mt-20">
          <h2 id="judul-serupa" className="judul-3 mb-5 md:mb-8">
            Model serupa
          </h2>
          <KisiProduk produk={serupa} />
        </section>
      )}
    </div>
  );
}
