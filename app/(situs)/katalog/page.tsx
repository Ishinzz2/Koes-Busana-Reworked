import type { Metadata } from "next";
import { SaringanKatalog } from "@/components/situs/saringan-katalog";
import { KisiProduk } from "@/components/situs/kartu-produk";
import { KepalaHalaman, Kosong, Remah } from "@/components/ui/halaman";
import { TombolTautan } from "@/components/ui/tombol";
import { jenisDariSlug, pilihanJenis } from "@/lib/jenis";
import {
  PER_HALAMAN,
  URUTAN,
  ambilHalamanKatalog,
  ambilJenisKategori,
  ambilKategori,
  type KunciUrutan,
} from "@/lib/katalog";

type Cari = { kategori?: string; jenis?: string; cari?: string; urut?: string; halaman?: string };

/** Susun alamat katalog; nilai bawaan tidak ditulis agar URL tetap bersih. */
function alamat(p: Cari) {
  const q = new URLSearchParams();
  if (p.kategori) q.set("kategori", p.kategori);
  if (p.jenis) q.set("jenis", p.jenis);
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
    jenis: jenisDariSlug(satu(p.jenis))?.slug,
    cari: satu(p.cari)?.slice(0, 60),
    urut: satu(p.urut),
    halaman: satu(p.halaman),
  };
}

const judulKatalog = (jenis?: string, kategori?: string) => [jenis ?? "Busana", kategori].filter(Boolean).join(" ");

export async function generateMetadata({ searchParams }: PageProps<"/katalog">): Promise<Metadata> {
  const { kategori: slug, jenis: slugJenis } = await bacaCari(searchParams);
  const kategori = (await ambilKategori()).find((k) => k.slug === slug);
  const jenis = jenisDariSlug(slugJenis);
  return {
    title: jenis || kategori ? judulKatalog(jenis?.nama, kategori?.title) : "Katalog busana",
    description: "Semua model Koes Busana yang bisa dipesan, lengkap dengan harga dan ukuran.",
    alternates: { canonical: alamat({ kategori: kategori?.slug, jenis: jenis?.slug }) },
  };
}

export default async function HalamanKatalog({ searchParams }: PageProps<"/katalog">) {
  const cari = await bacaCari(searchParams);
  const urut: KunciUrutan = cari.urut && cari.urut in URUTAN ? (cari.urut as KunciUrutan) : "terbaru";
  const halaman = Math.min(Math.max(1, Math.trunc(Number(cari.halaman)) || 1), 500);

  const [kategori, jenisProduk, { produk, total }] = await Promise.all([
    ambilKategori(),
    ambilJenisKategori(cari.kategori ?? null),
    ambilHalamanKatalog({
      halaman,
      kategori: cari.kategori ?? null,
      jenis: cari.jenis,
      cari: cari.cari ?? null,
      urut,
    }),
  ]);
  const jumlahHalaman = Math.max(1, Math.ceil(total / PER_HALAMAN));
  const terpilih = kategori.find((k) => k.slug === cari.kategori);
  const jenis = jenisDariSlug(cari.jenis);
  const tautanCustom = `/desain-custom${jenis ? `?${new URLSearchParams({ jenis: jenis.slug, ...(terpilih && { untuk: terpilih.slug }) })}` : ""}`;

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
      <KepalaHalaman judul={jenis || terpilih ? judulKatalog(jenis?.nama, terpilih?.title) : "Katalog busana"}>
        {terpilih?.description ??
          "Semua model yang tersedia untuk dipesan. Gunakan pencarian dan kategori untuk menemukan yang kamu cari."}
      </KepalaHalaman>

      <div className="mb-6">
        <SaringanKatalog
          cari={cari.cari ?? ""}
          urut={urut}
          jenis={cari.jenis ?? ""}
          pilihanJenis={pilihanJenis(jenisProduk, cari.kategori ?? null)}
          pilihan={Object.entries(URUTAN).map(([nilai, { label }]) => ({ nilai, label }))}
        />
      </div>

      <p role="status" className="mb-6 text-sm text-muted">
        {total} produk ditampilkan{cari.cari && ` untuk “${cari.cari}”`}
      </p>

      {produk.length > 0 ? (
        <KisiProduk produk={produk} utama={4} />
      ) : jenis && !cari.cari ? (
        <Kosong
          judul={`${judulKatalog(jenis.nama, terpilih?.title)} belum ada di katalog`}
          aksi={
            <div className="flex flex-wrap justify-center gap-3">
              <TombolTautan href={tautanCustom}>Buat custom</TombolTautan>
              <TombolTautan varian="garis" href={alamat({ kategori: cari.kategori })}>
                Lihat jenis lain
              </TombolTautan>
            </div>
          }
        >
          Kami tetap bisa menjahitnya. Kirim foto referensi atau ceritakan modelnya, lalu kami beri harganya.
        </Kosong>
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
