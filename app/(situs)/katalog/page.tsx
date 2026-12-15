import type { Metadata } from "next";
import Link from "next/link";
import { SaringanKatalog } from "@/components/situs/saringan-katalog";
import { KisiProduk } from "@/components/situs/kartu-produk";
import { KepalaHalaman, Kosong, Remah } from "@/components/ui/halaman";
import { TombolTautan } from "@/components/ui/tombol";
import { cn } from "@/lib/cn";
import { PER_HALAMAN, URUTAN, ambilHalamanKatalog, ambilKategori, type KunciUrutan } from "@/lib/katalog";

type Cari = { kategori?: string; cari?: string; urut?: string; halaman?: string };

/** Susun alamat katalog; nilai bawaan tidak ditulis agar URL tetap bersih. */
function alamat(p: Cari) {
  const q = new URLSearchParams();
  if (p.kategori) q.set("kategori", p.kategori);
  if (p.cari) q.set("cari", p.cari);
  if (p.urut && p.urut !== "terbaru") q.set("urut", p.urut);
  if (p.halaman && p.halaman !== "1") q.set("halaman", p.halaman);
  return q.size > 0 ? `/katalog?${q}` : "/katalog";
}

const satu = (nilai: string | string[] | undefined) => (Array.isArray(nilai) ? nilai[0] : nilai);

async function bacaCari(searchParams: PageProps<"/katalog">["searchParams"]): Promise<Cari> {
  const p = await searchParams;
  return {
    kategori: satu(p.kategori),
    cari: satu(p.cari)?.slice(0, 60),
    urut: satu(p.urut),
    halaman: satu(p.halaman),
  };
}

export async function generateMetadata({ searchParams }: PageProps<"/katalog">): Promise<Metadata> {
  const { kategori: slug } = await bacaCari(searchParams);
  const kategori = (await ambilKategori()).find((k) => k.slug === slug);
  return {
    title: kategori ? `Busana ${kategori.title}` : "Katalog busana",
    description: "Semua model Koes Busana yang bisa dipesan, lengkap dengan harga dan ukuran.",
    alternates: { canonical: alamat({ kategori: kategori?.slug }) },
  };
}

export default async function HalamanKatalog({ searchParams }: PageProps<"/katalog">) {
  const cari = await bacaCari(searchParams);
  const urut: KunciUrutan = cari.urut && cari.urut in URUTAN ? (cari.urut as KunciUrutan) : "terbaru";
  const halaman = Math.min(Math.max(1, Math.trunc(Number(cari.halaman)) || 1), 500);

  const [kategori, { produk, total }] = await Promise.all([
    ambilKategori(),
    ambilHalamanKatalog({
      halaman,
      kategori: cari.kategori ?? null,
      cari: cari.cari ?? null,
      urut,
    }),
  ]);
  const jumlahHalaman = Math.max(1, Math.ceil(total / PER_HALAMAN));
  const terpilih = kategori.find((k) => k.slug === cari.kategori);

  return (
    <div className="wadah py-6 md:py-12">
      <Remah
        jejak={[
          { label: "Beranda", href: "/" },
          ...(terpilih
            ? [{ label: "Katalog", href: "/katalog" }, { label: terpilih.title }]
            : [{ label: "Katalog" }]),
        ]}
      />
      <KepalaHalaman judul={terpilih ? `Busana ${terpilih.title}` : "Katalog busana"}>
        {terpilih?.description ??
          "Semua model yang tersedia untuk dipesan. Gunakan pencarian dan kategori untuk menemukan yang kamu cari."}
      </KepalaHalaman>

      <div className="mb-6 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <SaringanKatalog
          cari={cari.cari ?? ""}
          urut={urut}
          pilihan={Object.entries(URUTAN).map(([nilai, { label }]) => ({ nilai, label }))}
        />
        <nav aria-label="Saring kategori">
          <ul className="flex flex-wrap gap-2">
            {[{ slug: undefined, title: "Semua" }, ...kategori].map((k) => {
              const aktif = k.slug === cari.kategori;
              return (
                <li key={k.title}>
                  <Link
                    href={alamat({ ...cari, kategori: k.slug, halaman: undefined })}
                    aria-current={aktif ? "true" : undefined}
                    className={cn(
                      "flex min-h-11 items-center rounded-full border px-5 text-sm",
                      aktif
                        ? "border-olive-deep bg-olive-deep font-semibold text-paper"
                        : "border-line-strong hover:border-ink"
                    )}
                  >
                    {k.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <p role="status" className="mb-6 text-sm text-muted">
        {total} produk ditampilkan{cari.cari && ` untuk “${cari.cari}”`}
      </p>

      {produk.length > 0 ? (
        <KisiProduk produk={produk} utama={4} />
      ) : (
        <Kosong
          judul="Tidak ada produk yang cocok"
          aksi={<TombolTautan href="/katalog">Hapus filter</TombolTautan>}
        >
          Coba kata kunci lain atau hapus filter untuk melihat seluruh koleksi.
        </Kosong>
      )}

      {jumlahHalaman > 1 && (
        <nav aria-label="Halaman katalog" className="mt-12 flex items-center justify-between gap-4">
          {halaman > 1 ? (
            <TombolTautan varian="garis" href={alamat({ ...cari, halaman: String(halaman - 1) })}>
              Sebelumnya
            </TombolTautan>
          ) : (
            <span />
          )}
          <p className="text-sm text-muted">
            Halaman {halaman} dari {jumlahHalaman}
          </p>
          {halaman < jumlahHalaman ? (
            <TombolTautan varian="garis" href={alamat({ ...cari, halaman: String(halaman + 1) })}>
              Berikutnya
            </TombolTautan>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
