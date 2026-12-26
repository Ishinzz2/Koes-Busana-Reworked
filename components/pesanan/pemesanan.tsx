"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ProfilUkuran } from "@/lib/profil-ukuran";
import { kirim, muatPenuh, useAksi } from "@/lib/klien";
import {
  alamatKirimDari,
  alamatTagihanDari,
  hapusDraf,
  kunciBaru,
  namaPenerimaDari,
  pakaiAlamatAkun,
  useDraf,
  type Draf,
  type ItemDraf,
} from "./draf";
import type { Pemesan } from "./pengantaran";
import { FormPemesanan, galatPemesanan } from "./form-pemesanan";
import { LangkahPesanan } from "./langkah";
import { MetodeBayar } from "./metode-bayar";
import { barisTampil, keUkuran, segarkanBaris } from "./baris-ukuran";
import { titikWajib, type BarisTabelUkuran, type KelompokUkuran } from "@/lib/ukuran";
import { usePengaturan } from "@/components/situs/pengaturan";
import { adaKonsultasi } from "@/lib/tagihan";

export type ProdukPesan = {
  id: string;
  slug: string;
  nama: string;
  kategori: string;
  harga: number | null;
  ukuran: string[];
  warna: string[];
  tabelUkuran: BarisTabelUkuran[];
  kelompok: KelompokUkuran;
  foto: string | null;
  pengerjaan: string | null;
};

export type BarisPesan = ItemDraf & { produk: ProdukPesan };

/** Warna yang masih tersedia; draf lama atau warna yang sudah dihapus kembali ke warna pertama. */
const warnaSah = (p: ProdukPesan, warna?: string | null) =>
  warna && p.warna.includes(warna) ? warna : (p.warna[0] ?? null);

const judul = {
  1: ["Form pemesanan", "Pilih model dan ukuran, lalu tentukan pengantarannya."],
  2: ["Metode & pembayaran", "Periksa kembali data pengiriman, lalu pilih skema dan cara membayar."],
} as const;

export function Pemesanan({
  produk,
  pemesan,
  profil,
  online,
}: {
  produk: ProdukPesan[];
  pemesan: Pemesan;
  profil: ProfilUkuran[];
  /** QRIS bisa dipakai: Midtrans aktif, atau simulasi di mode lokal. */
  online: boolean;
}) {
  const { rekening } = usePengaturan();
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const atas = useRef<HTMLDivElement>(null);
  // Setelah sekali diperiksa, galat mengikuti isian dan hilang begitu dibetulkan.
  const [diperiksa, setDiperiksa] = useState(false);
  const { memuat, galat, jalankan } = useAksi();

  const [draf, ubah, tandaiTerkirim] = useDraf((d) => {
    const items = d.items.flatMap((i) => {
      const p = produk.find((x) => x.id === i.productId);
      return p ? [{ ...i, warna: warnaSah(p, i.warna) }] : [];
    });
    const diminta = produk.find((p) => p.slug === params.get("produk"));
    if (diminta) {
      const ukuran = params.get("ukuran");
      const pilih = ukuran && diminta.ukuran.includes(ukuran) ? ukuran : (diminta.ukuran[0] ?? null);
      const jumlah = Math.min(99, Math.max(1, Math.trunc(Number(params.get("jumlah"))) || 1));
      const warna = warnaSah(diminta, params.get("warna"));
      const ada = items.find((i) => i.productId === diminta.id && i.ukuran === pilih && i.warna === warna);
      if (ada) ada.jumlah = jumlah;
      else items.push({ kunci: kunciBaru(), productId: diminta.id, ukuran: pilih, warna, jumlah });
      // Buang parameter supaya muat ulang tidak menimpa perubahan jumlah.
      window.history.replaceState(null, "", pathname);
    }
    return {
      ...d,
      items,
      noWhatsapp: d.noWhatsapp || pemesan.noWhatsapp,
      metodePembayaran:
        d.metodePembayaran === "qris" && !online ? (rekening ? "transfer" : "butik") : d.metodePembayaran,
      ukuranBadan: segarkanBaris(d.ukuranBadan),
    };
  });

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

  const wajib = titikWajib(baris.map((b) => b.produk.kelompok));

  function pindah(langkah: Draf["langkah"]) {
    ubah({ langkah });
    // Fokus ke judul agar pembaca layar dan keyboard mengikuti langkah baru.
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0 });
      atas.current?.focus({ preventScroll: true });
    });
  }

  function keMetode() {
    const salah = galatPemesanan(draf!, pemesan, wajib);
    setDiperiksa(true);
    if (Object.keys(salah).length === 0) {
      pindah(2);
      return;
    }
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>("[aria-invalid=true], [data-galat]")?.focus(),
    );
  }

  const siapBayar = !adaKonsultasi(baris.map((b) => b.produk.harga));

  const simpan = () =>
    jalankan(async () => {
      const skema = draf.skemaPembayaran === "dp" ? "dp" : "penuh";
      const alamatKirim = alamatKirimDari(draf, pemesan.alamat);
      const hasil = await kirim<{ orderId: string; nomorPesanan: string; siapBayar: boolean }>(
        "/api/pesanan",
        {
          items: draf.items.map(({ productId, ukuran, warna, jumlah }) => ({ productId, ukuran, warna, jumlah })),
          namaPemesan: namaPenerimaDari(draf, pemesan.nama),
          noWhatsapp: draf.noWhatsapp,
          catatan: draf.catatan.trim() || null,
          pengambilan: draf.pengambilan,
          alamatKirim,
          alamatPenagihan: alamatTagihanDari(draf, pemesan.alamat),
          rencanaBayar: siapBayar ? { metode: draf.metodePembayaran, skema } : null,
          caraUkur: draf.caraUkur,
          ukuranBadan: draf.caraUkur === "badan" ? keUkuran(barisTampil(draf.ukuranBadan, wajib)) : [],
          jadwalUkur: draf.caraUkur === "ditempat" ? draf.jadwalUkur : null,
        },
      );
      tandaiTerkirim();

      // Pesanan sudah tersimpan; langkah di bawah boleh gagal dan bisa diulang
      // dari akun atau halaman pesanan.
      if (alamatKirim && draf.simpanAlamat && !pakaiAlamatAkun(draf, pemesan.alamat)) {
        await kirim("/api/akun/alamat", alamatKirim, "PUT").catch(() => {});
      }
      if (hasil.siapBayar && draf.metodePembayaran === "qris") {
        const bayar = await kirim<{ url: string }>("/api/pembayaran/online", {
          orderId: hasil.orderId,
          jenis: skema,
          metode: "qris",
        }).catch(() => null);
        // Alamat luar berarti halaman Midtrans; simulasi lokal ada di halaman pesanan.
        if (bayar && !bayar.url.startsWith("/")) await muatPenuh(bayar.url);
      }
      await muatPenuh(`/pesanan-saya/${hasil.nomorPesanan}?baru=1`);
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
            <button type="button" onClick={() => pindah(1)} className="hover:text-ink hover:underline">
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
          <p className="mt-2 max-w-2xl text-sm text-muted md:text-base">{judul[draf.langkah][1]}</p>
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
            pemesan={pemesan}
            wajib={wajib}
            galat={diperiksa ? galatPemesanan(draf, pemesan, wajib) : {}}
            onLanjut={keMetode}
          />
        ) : (
          <MetodeBayar
            draf={draf}
            ubah={ubah}
            baris={baris}
            pemesan={pemesan}
            online={online}
            siapBayar={siapBayar}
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
