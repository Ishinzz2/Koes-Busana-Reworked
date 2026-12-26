import type { Metadata } from "next";
import { SaringanKatalog } from "@/components/situs/saringan-katalog";
import { KisiProduk } from "@/components/situs/kartu-produk";
import { AjakanSeragam, ID_KATALOG_SERAGAM } from "@/components/situs/seragam";
import { KepalaHalaman, Kosong, Remah } from "@/components/ui/halaman";
import { TombolTautan } from "@/components/ui/tombol";
import { jenisDariSlug, pilihanJenis } from "@/lib/jenis";
import { PER_HALAMAN, URUTAN, ambilHalamanKatalog, ambilKategori, type KunciUrutan } from "@/lib/katalog";
import { RENTANG_HARGA } from "@/lib/saringan";
import { NAMA_WARNA } from "@/lib/warna";

type Cari = {
  kategori?: string;
  jenis?: string;
  ukuran?: string[];
  harga?: string;
  warna?: string[];
  cari?: string;
  urut?: string;
  halaman?: string;
};

/** Susun alamat katalog; nilai bawaan tidak ditulis agar URL tetap bersih. */
function alamat(p: Cari) {
  const q = new URLSearchParams();
  if (p.kategori) q.set("kategori", p.kategori);
  if (p.jenis) q.set("jenis", p.jenis);
  if (p.ukuran?.length) q.set("ukuran", p.ukuran.join(","));
  if (p.harga) q.set("harga", p.harga);
  if (p.warna?.length) q.set("warna", p.warna.join(","));
  if (p.cari) q.set("cari", p.cari);
  if (p.urut && p.urut !== "terbaru") q.set("urut", p.urut);
  if (p.halaman && p.halaman !== "1") q.set("halaman", p.halaman);
  return q.size > 0 ? `/katalog?${q}` : "/katalog";
}

const satu = (nilai: string | string[] | undefined) => (Array.isArray(nilai) ? nilai[0] : nilai);
/** Beberapa pilihan ditulis dengan koma, misalnya `ukuran=M,L`. */
const beberapa = (nilai: string | string[] | undefined) =>
  [...new Set((satu(nilai) ?? "").slice(0, 200).split(","))].filter(Boolean);

async function bacaCari(searchParams: PageProps<"/katalog">["searchParams"]): Promise<Cari> {
  const p = await searchParams;
  return {
    kategori: satu(p.kategori),
    jenis: jenisDariSlug(satu(p.jenis))?.slug,
    ukuran: beberapa(p.ukuran),
    harga: RENTANG_HARGA.find((h) => h.nilai === satu(p.harga))?.nilai,
    warna: beberapa(p.warna).filter((w) => NAMA_WARNA.includes(w)),
    cari: satu(p.cari)?.slice(0, 60),
    urut: satu(p.urut),
    halaman: satu(p.halaman),
  };
}

const SERAGAM = "seragam";
const judulKatalog = (jenis?: string, kategori?: string) => [jenis ?? "Busana", kategori].filter(Boolean).join(" ");

export async function generateMetadata({ searchParams }: PageProps<"/katalog">): Promise<Metadata> {
  const { kategori: slug, jenis: slugJenis } = await bacaCari(searchParams);
  const kategori = (await ambilKategori()).find((k) => k.slug === slug);
  const jenis = jenisDariSlug(slugJenis);
  return {
    title:
      slug === SERAGAM ? "Seragam custom" : jenis || kategori ? judulKatalog(jenis?.nama, kategori?.title) : "Katalog busana",
    description:
      slug === SERAGAM
        ? "Jahit seragam sekolah, kantor, dan komunitas dari desainmu sendiri, atau pilih model yang sudah ada."
        : "Semua model Koes Busana yang bisa dipesan, lengkap dengan harga dan ukuran.",
    alternates: { canonical: alamat({ kategori: kategori?.slug, jenis: jenis?.slug }) },
  };
}

export default async function HalamanKatalog({ searchParams }: PageProps<"/katalog">) {
  const cari = await bacaCari(searchParams);
  const urut: KunciUrutan = cari.urut && cari.urut in URUTAN ? (cari.urut as KunciUrutan) : "terbaru";
  const halaman = Math.min(Math.max(1, Math.trunc(Number(cari.halaman)) || 1), 500);

  const saringan = { jenis: cari.jenis, ukuran: cari.ukuran ?? [], harga: cari.harga, warna: cari.warna ?? [] };
  const [kategori, { produk, total, jenisProduk, pilihan }] = await Promise.all([
    ambilKategori(),
    ambilHalamanKatalog({
      ...saringan,
      halaman,
      kategori: cari.kategori ?? null,
      cari: cari.cari ?? null,
      urut,
    }),
  ]);
  const daftarJenis = pilihanJenis(jenisProduk, cari.kategori ?? null);
  const jumlahHalaman = Math.max(1, Math.ceil(total / PER_HALAMAN));
  const terpilih = kategori.find((k) => k.slug === cari.kategori);
  const jenis = jenisDariSlug(cari.jenis);
  const seragam = terpilih?.slug === SERAGAM;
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
      {seragam ? (
        <>
          <KepalaHalaman judul="Seragam dari desainmu sendiri">
            Untuk sekolah, kantor, dan komunitas. Kirim desain yang sudah kamu punya, atau pilih model yang tersedia
            di bawah.
          </KepalaHalaman>
          {halaman === 1 && <AjakanSeragam />}
          <h2 id={ID_KATALOG_SERAGAM} className="judul-2">Atau pilih model yang sudah ada</h2>
          <p className="mt-2 mb-4 text-muted">Harga dan ukurannya sudah tersedia, jadi bisa langsung dipesan.</p>
        </>
      ) : (
        <KepalaHalaman judul={jenis || terpilih ? judulKatalog(jenis?.nama, terpilih?.title) : "Katalog busana"}>
          {terpilih?.description ??
            "Semua model yang tersedia untuk dipesan. Gunakan pencarian dan kategori untuk menemukan yang kamu cari."}
        </KepalaHalaman>
      )}

      <SaringanKatalog
        cari={cari.cari ?? ""}
        urut={urut}
        pilihanUrut={Object.entries(URUTAN).map(([nilai, { label }]) => ({ nilai, label }))}
        saringan={saringan}
        pilihanJenis={daftarJenis}
        pilihan={pilihan}
        total={total}
      />

      <p role="status" className="mt-2 mb-6 text-sm text-muted">
        {`${total} produk ditampilkan${cari.cari ? ` untuk “${cari.cari}”` : ""}`}
      </p>

      {produk.length > 0 ? (
        <KisiProduk produk={produk} utama={4} />
      ) : jenis && !daftarJenis.ada.some((j) => j.slug === jenis.slug) ? (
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
          aksi={<TombolTautan href={alamat({ kategori: cari.kategori })}>Hapus filter</TombolTautan>}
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
