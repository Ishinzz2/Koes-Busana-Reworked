import type { Metadata } from "next";
import { FormDesain } from "@/components/pesanan/form-desain";
import { TombolWa } from "@/components/situs/tautan-wa";
import { KepalaHalaman, Remah } from "@/components/ui/halaman";
import { TombolTautan } from "@/components/ui/tombol";
import { getSessionUser } from "@/lib/auth";
import { penyimpananBuktiSiap } from "@/lib/berkas";
import { PEMAKAI, jenisDariSlug } from "@/lib/jenis";
import { ambilPengaturan } from "@/lib/pengaturan-server";
import { ambilProfilUkuran } from "@/lib/profil-ukuran";

export const metadata: Metadata = {
  title: "Desain custom",
  description:
    "Punya desain sendiri? Kirim foto referensi dan ceritakan modelnya. Harga disepakati dulu sebelum kain dipotong.",
  alternates: { canonical: "/desain-custom" },
};

export default async function HalamanDesainCustom({ searchParams }: PageProps<"/desain-custom">) {
  const cari = await searchParams;
  const jenis = jenisDariSlug(typeof cari.jenis === "string" ? cari.jenis : null);
  const untuk =
    PEMAKAI.find((p) => p === cari.untuk && (!jenis || jenis.untuk.includes(p))) ?? jenis?.untuk[0] ?? "wanita";
  const [user, { angkaDasar, dpPersen }] = await Promise.all([getSessionUser(), ambilPengaturan()]);
  const lanjut = `/desain-custom${jenis ? `?jenis=${jenis.slug}&untuk=${untuk}` : ""}`;

  const seragam = jenis?.slug === "seragam";

  const langkah = [
    seragam
      ? ["Kirim desainmu", "Gambar atau foto contoh, cerita modelnya, dan jumlah per ukuran."]
      : ["Kirim desainmu", "Foto referensi, cerita modelnya, dan cara mengukur badan."],
    ["Kami beri harga", "Harga dan target selesai mengikuti bahan dan tingkat kerumitan. Masih bisa dibicarakan."],
    ["Kamu setujui", `Membayar DP ${dpPersen}% berarti setuju, dan jahitan dimulai. Bila belum cocok, tidak perlu membayar.`],
  ];

  return (
    <div className="wadah py-6 md:py-12">
      <Remah jejak={[{ label: "Beranda", href: "/" }, { label: "Desain custom" }]} />
      <KepalaHalaman judul={seragam ? "Seragam dari desainmu sendiri" : "Buat dari desainmu sendiri"}>
        {seragam
          ? "Untuk sekolah, kantor, atau komunitas. Kirim desainnya dan jumlah tiap ukuran, lalu kami beri harga."
          : "Modelnya tidak ada di katalog? Kirim referensinya, dan kami jahitkan sesuai ukuranmu."}
      </KepalaHalaman>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
        <aside className="rounded-panel bg-linen p-5 md:p-6 lg:sticky lg:top-24 lg:order-2">
          <h2 className="judul-4">Cara kerjanya</h2>
          <ol className="mt-4 grid gap-4 text-sm">
            {langkah.map(([judul, teks], i) => (
              <li key={judul} className="flex gap-3">
                <span
                  aria-hidden
                  className="grid size-6 shrink-0 place-items-center rounded-full bg-olive-deep text-xs font-semibold text-paper"
                >
                  {i + 1}
                </span>
                <div>
                  <p className="font-semibold">{judul}</p>
                  <p className="text-muted">{teks}</p>
                </div>
              </li>
            ))}
          </ol>
          <TombolWa
            varian="garis"
            className="mt-5 w-full"
            pesan={`Halo Koes Busana, saya ingin konsultasi ${seragam ? "seragam dengan desain sendiri" : "desain custom"}.`}
          />
        </aside>
        {user ? (
          <FormDesain
            awal={{ jenis: jenis?.slug ?? "", untuk }}
            pemesan={{ nama: user.name, noWhatsapp: user.noWhatsapp ?? "", alamat: user.alamat ?? null }}
            profil={await ambilProfilUkuran(user._id)}
            angkaDasar={angkaDasar}
            bolehFoto={penyimpananBuktiSiap}
          />
        ) : (
          <div className="rounded-panel border border-line bg-panel p-6 md:p-8">
            <h2 className="judul-3">Masuk untuk mulai</h2>
            <p className="mt-2 text-muted">
              Akun dipakai untuk menyimpan desainmu, mengabari harga, dan memantau jahitannya.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <TombolTautan href={`/masuk?lanjut=${encodeURIComponent(lanjut)}`}>Masuk</TombolTautan>
              <TombolTautan href={`/daftar?lanjut=${encodeURIComponent(lanjut)}`} varian="garis">
                Buat akun
              </TombolTautan>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
