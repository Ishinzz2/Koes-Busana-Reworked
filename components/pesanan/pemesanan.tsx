"use client";

import { useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Pesan } from "@/components/ui/halaman";
import type { ProfilUkuran } from "@/lib/profil-ukuran";
import { useAksi, kirim } from "@/lib/klien";
import { hapusDraf, kunciBaru, useDraf, type Draf, type ItemDraf } from "./draf";
import { LangkahPesanan } from "./langkah";
import { LangkahDetail, galatDetail, type GalatDetail } from "./langkah-detail";
import { LangkahPilih } from "./langkah-pilih";
import { LangkahTinjau } from "./langkah-tinjau";
import { PesananTersimpan } from "./pesanan-tersimpan";
import { barisUkuran, keUkuran, NAMA_UKURAN } from "./ukuran-badan";

export type ProdukPesan = {
  id: string;
  slug: string;
  nama: string;
  kategori: string;
  harga: number | null;
  ukuran: string[];
  foto: string | null;
  pengerjaan: string | null;
};

export type BarisPesan = ItemDraf & { produk: ProdukPesan };

const judul = {
  1: ["Pemesanan", "Pilih model dan ukurannya. Satu pesanan bisa berisi beberapa model."],
  2: ["Detail pesanan", "Isi data pemesan dan ukuran badan. Semua isian bisa diubah sebelum disimpan."],
  3: ["Konfirmasi", "Periksa sekali lagi, lalu simpan pesananmu."],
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
  const atas = useRef<HTMLDivElement>(null);
  const [nomor, setNomor] = useState<string | null>(null);
  const [galatPilih, setGalatPilih] = useState<string | null>(null);
  const [galatIsian, setGalatIsian] = useState<GalatDetail>({});
  const { memuat, galat, jalankan } = useAksi();

  const [draf, ubah] = useDraf((d) => {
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
    return {
      ...d,
      items,
      langkah: diminta || items.length === 0 ? 1 : d.langkah,
      namaPemesan: d.namaPemesan || pemesan?.nama || "",
      noWhatsapp: d.noWhatsapp || pemesan?.noWhatsapp || "",
      ukuranBadan:
        d.ukuranBadan.length > 0 ? d.ukuranBadan : NAMA_UKURAN.slice(0, 4).map((n) => barisUkuran(n)),
    };
  });

  if (nomor) return <PesananTersimpan nomor={nomor} />;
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

  function keDetail() {
    const kosong = baris.length === 0;
    setGalatPilih(kosong ? "Pilih minimal satu produk sebelum lanjut ke detail pesanan." : null);
    if (!kosong) pindah(2);
  }

  function keTinjau() {
    const salah = galatDetail(draf!);
    setGalatIsian(salah);
    if (Object.keys(salah).length === 0) {
      pindah(3);
      return;
    }
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>("[aria-invalid=true], [data-galat]")?.focus()
    );
  }

  const simpan = () =>
    jalankan(async () => {
      const hasil = await kirim<{ nomorPesanan: string }>("/api/pesanan", {
        items: draf.items.map(({ productId, ukuran, jumlah }) => ({ productId, ukuran, jumlah })),
        namaPemesan: draf.namaPemesan,
        noWhatsapp: draf.noWhatsapp,
        catatan: draf.catatan.trim() || null,
        pengambilan: draf.pengambilan,
        alamatKirim: draf.pengambilan === "kirim" ? draf.alamatKirim : null,
        ukuranBadan: keUkuran(draf.ukuranBadan),
      });
      hapusDraf();
      setNomor(hasil.nomorPesanan);
      window.scrollTo({ top: 0 });
    });

  return (
    <>
      <div ref={atas} tabIndex={-1} className="mb-6 outline-none md:mb-8">
        <h1 className="judul-1">{judul[draf.langkah][0]}</h1>
        <p className="mt-2 text-muted">{judul[draf.langkah][1]}</p>
      </div>
      <LangkahPesanan aktif={draf.langkah} />
      {galatPilih && draf.langkah === 1 && baris.length === 0 && (
        <Pesan nada="galat" className="mb-6">
          {galatPilih}
        </Pesan>
      )}
      {draf.langkah === 1 && (
        <LangkahPilih
          produk={produk}
          baris={baris}
          onUbah={(items) => ubah({ items })}
          onLanjut={keDetail}
        />
      )}
      {draf.langkah === 2 && (
        <LangkahDetail
          draf={draf}
          ubah={ubah}
          baris={baris}
          profil={profil}
          galat={galatIsian}
          onKembali={() => pindah(1)}
          onLanjut={keTinjau}
        />
      )}
      {draf.langkah === 3 && (
        <LangkahTinjau
          draf={draf}
          baris={baris}
          masuk={pemesan !== null}
          memuat={memuat}
          galat={galat}
          onUbah={pindah}
          onSimpan={simpan}
        />
      )}
    </>
  );
}
