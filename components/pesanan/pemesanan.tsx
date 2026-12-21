"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ProfilUkuran } from "@/lib/profil-ukuran";
import { useAksi, kirim } from "@/lib/klien";
import { hapusDraf, kunciBaru, useDraf, type Draf, type ItemDraf } from "./draf";
import { FormPemesanan, galatPemesanan, type GalatPemesanan } from "./form-pemesanan";
import { InstruksiBayar } from "./instruksi-bayar";
import { LangkahPesanan } from "./langkah";
import { MetodeBayar } from "./metode-bayar";
import { ONGKIR_REGULER, totalPerkiraan } from "./ringkasan";
import { barisLengkap, keUkuran } from "./ukuran-badan";
import type { BarisTabelUkuran } from "@/lib/ukuran";
import { jumlahDPDari } from "@/lib/tagihan";

export type ProdukPesan = {
  id: string;
  slug: string;
  nama: string;
  kategori: string;
  harga: number | null;
  ukuran: string[];
  tabelUkuran: BarisTabelUkuran[];
  foto: string | null;
  pengerjaan: string | null;
};

export type BarisPesan = ItemDraf & { produk: ProdukPesan };

const judul = {
  1: [
    "Form pemesanan",
    "Lengkapi informasi kontak dan pengantaran Anda, atau konsultasikan ukuran custom via WhatsApp.",
  ],
  2: [
    "Metode & pembayaran",
    "Periksa kembali data pengiriman, pilih skema serta metode pembayaran, lalu selesaikan transaksi.",
  ],
} as const;

export function Pemesanan({
  produk,
  pemesan,
  profil,
}: {
  produk: ProdukPesan[];
  pemesan: { nama: string; noWhatsapp: string } | null;
  profil: ProfilUkuran[];
}) {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const atas = useRef<HTMLDivElement>(null);
  const [nomorTersimpan, setNomorTersimpan] = useState<string | null>(null);
  const [pesananBayar, setPesananBayar] = useState<{
    nomor: string;
    nominal: number;
    skema: Draf["skemaPembayaran"];
    metode: Draf["metodePembayaran"];
  } | null>(null);
  const [galatIsian, setGalatIsian] = useState<GalatPemesanan>({});
  const { memuat, galat, jalankan } = useAksi();

  const [draf, ubah, tandaiTerkirim] = useDraf((d) => {
    const items = d.items.filter((i) => produk.some((p) => p.id === i.productId));
    const diminta = produk.find((p) => p.slug === params.get("produk"));
    if (diminta) {
      const ukuran = params.get("ukuran");
      const pilih = ukuran && diminta.ukuran.includes(ukuran) ? ukuran : (diminta.ukuran[0] ?? null);
      const jumlah = Math.min(99, Math.max(1, Math.trunc(Number(params.get("jumlah"))) || 1));
      const ada = items.find((i) => i.productId === diminta.id && i.ukuran === pilih);
      if (ada) ada.jumlah = jumlah;
      else items.push({ kunci: kunciBaru(), productId: diminta.id, ukuran: pilih, jumlah });
      // Buang parameter supaya muat ulang tidak menimpa perubahan jumlah.
      window.history.replaceState(null, "", pathname);
    }
    const namaAwal = d.namaPemesan || pemesan?.nama || "";
    const bagianNama = namaAwal.trim().split(/\s+/);
    const namaDepan = d.namaDepan || bagianNama[0] || "";
    const namaBelakang = d.namaBelakang || bagianNama.slice(1).join(" ") || "";
    const noWa = d.noWhatsapp || pemesan?.noWhatsapp || "";

    return {
      ...d,
      items,
      namaPemesan: namaAwal,
      namaDepan,
      namaBelakang,
      noWhatsapp: noWa,
      kontak: d.kontak || noWa,
      ukuranBadan:
        d.ukuranBadan.length > 0 ? d.ukuranBadan : barisLengkap(),
    };
  });

  if (pesananBayar) {
    return (
      <div key={`bayar-${pesananBayar.nomor}`} className="animasi-masuk">
        <InstruksiBayar
          nomorPesanan={pesananBayar.nomor}
          nominalBayar={pesananBayar.nominal}
          skemaPembayaran={pesananBayar.skema}
          metode={pesananBayar.metode}
          onGantiMetode={() => {
            setPesananBayar(null);
            pindah(2);
          }}
        />
      </div>
    );
  }
  if (!draf) {
    return (
      <p role="status" className="py-24 text-center text-muted">
        Menyiapkan formulir…
      </p>
    );
  }

  const baris: BarisPesan[] = draf.items.map((i) => ({
    ...i,
    produk: produk.find((p) => p.id === i.productId)!,
  }));

  function pindah(langkah: Draf["langkah"]) {
    ubah({ langkah });
    // Fokus ke judul agar pembaca layar dan keyboard mengikuti langkah baru.
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0 });
      atas.current?.focus({ preventScroll: true });
    });
  }

  function keMetode() {
    const salah = galatPemesanan(draf!);
    setGalatIsian(salah);
    if (Object.keys(salah).length === 0) {
      pindah(2);
      return;
    }
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>("[aria-invalid=true], [data-galat]")?.focus()
    );
  }

  const simpan = () =>
    jalankan(async () => {
      const namaLengkap = `${draf.namaDepan} ${draf.namaBelakang}`.trim() || draf.namaPemesan.trim();
      const catatanGabung = [
        draf.patokan.trim() ? `Patokan: ${draf.patokan.trim()}` : null,
        draf.catatan.trim() || null,
      ]
        .filter(Boolean)
        .join("\n");

      let nomor = nomorTersimpan;
      if (!nomor) {
        const hasil = await kirim<{ nomorPesanan: string }>("/api/pesanan", {
          items: draf.items.map(({ productId, ukuran, jumlah }) => ({ productId, ukuran, jumlah })),
          namaPemesan: namaLengkap,
          noWhatsapp: draf.noWhatsapp,
          catatan: catatanGabung || null,
          pengambilan: draf.pengambilan,
          alamatKirim: draf.pengambilan === "kirim" ? draf.alamatKirim : null,
          caraUkur: draf.caraUkur,
          ukuranBadan: draf.caraUkur === "badan" ? keUkuran(draf.ukuranBadan) : [],
          jadwalUkur: draf.caraUkur === "ditempat" ? draf.jadwalUkur : null,
        });
        nomor = hasil.nomorPesanan;
        setNomorTersimpan(nomor);
        tandaiTerkirim();
      }
      const subtotal = totalPerkiraan(baris);
      const ongkir = draf.pengambilan === "kirim" ? ONGKIR_REGULER : 0;
      const total = subtotal > 0 ? subtotal + ongkir : 0;
      const nominal = draf.skemaPembayaran === "dp" && total > 0 ? jumlahDPDari(total) : total;

      setPesananBayar({
        nomor,
        nominal,
        skema: draf.skemaPembayaran,
        metode: draf.metodePembayaran,
      });
      window.scrollTo({ top: 0 });
    });

  function batal() {
    hapusDraf();
    router.push("/katalog");
  }

  return (
    <>
      <nav aria-label="Jejak halaman" className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <Link href="/" className="hover:text-ink hover:underline">
          Beranda
        </Link>
        <span aria-hidden>/</span>
        <Link href="/katalog" className="hover:text-ink hover:underline">
          Katalog
        </Link>
        <span aria-hidden>/</span>
        {draf.langkah === 1 ? (
          <span className="font-medium text-ink">Form Pemesanan</span>
        ) : (
          <>
            <button
              type="button"
              onClick={() => pindah(1)}
              className="hover:text-ink hover:underline"
            >
              Form Pemesanan
            </button>
            <span aria-hidden>/</span>
            <span className="font-medium text-ink">Pembayaran</span>
          </>
        )}
      </nav>

      <div
        ref={atas}
        tabIndex={-1}
        className="mb-8 flex flex-col gap-5 border-b border-line pb-6 outline-none lg:flex-row lg:items-end lg:justify-between"
      >
        <div>
          <h1 className="judul-1">{judul[draf.langkah][0]}</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted md:text-base">
            {judul[draf.langkah][1]}
          </p>
        </div>
        <LangkahPesanan aktif={draf.langkah} />
      </div>

      <div key={draf.langkah} className="animasi-masuk">
        {draf.langkah === 1 ? (
          <FormPemesanan
            draf={draf}
            ubah={ubah}
            baris={baris}
            produk={produk}
            profil={profil}
            masuk={pemesan !== null}
            galat={galatIsian}
            onLanjut={keMetode}
          />
        ) : (
          <MetodeBayar
            draf={draf}
            ubah={ubah}
            baris={baris}
            masuk={pemesan !== null}
            memuat={memuat}
            galat={galat}
            onUbah={() => pindah(1)}
            onSimpan={simpan}
            onBatal={batal}
          />
        )}
      </div>
    </>
  );
}
