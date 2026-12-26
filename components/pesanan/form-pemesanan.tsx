"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { Pesan } from "@/components/ui/halaman";
import { PengaturJumlah } from "@/components/ui/pengatur-jumlah";
import { PilihUkuran } from "@/components/ui/pilih-ukuran";
import { PilihWarna } from "@/components/ui/pilih-warna";
import { Tombol } from "@/components/ui/tombol";
import { cn } from "@/lib/cn";
import { formatRupiah, tanggalWib } from "@/lib/format";
import type { ProfilUkuran } from "@/lib/profil-ukuran";
import { usePengaturan } from "@/components/situs/pengaturan";
import { alamatLengkap, galatAlamat, type GalatAlamat } from "@/lib/alamat";
import { galatJadwalUkur, labelCaraUkur } from "@/lib/ukuran";
import {
  alamatKirimDari,
  kunciBaru,
  namaPenerimaDari,
  sumberTagihan,
  type Draf,
  type ItemDraf,
} from "./draf";
import { BagianPenagihan, BagianPengantaran, type Pemesan } from "./pengantaran";
import type { BarisPesan, ProdukPesan } from "./pemesanan";
import { RingkasanPesan } from "./ringkasan";
import { BagianCaraUkur } from "./cara-ukur";
import { TabelUkuran } from "./tabel-ukuran";
import { barisTampil, galatUkuran, keUkuran } from "./baris-ukuran";

export type GalatPemesanan = {
  produk?: string;
  nama?: string;
  noWhatsapp?: string;
  ukuran?: string;
  jadwal?: string;
  alamat?: GalatAlamat;
  alamatPenagihan?: GalatAlamat;
};

/** Validasi cepat di browser; server tetap memeriksa ulang semuanya. */
export function galatPemesanan(d: Draf, pemesan: Pemesan, wajib: string[]): GalatPemesanan {
  const g: GalatPemesanan = {};
  if (d.items.length === 0) g.produk = "Pilih minimal satu produk sebelum lanjut.";
  if (namaPenerimaDari(d, pemesan.nama).length < 2) g.nama = "Nama penerima wajib diisi.";
  const digit = d.noWhatsapp.replace(/\D/g, "").length;
  if (digit < 9 || digit > 15) g.noWhatsapp = "Isi nomor WhatsApp yang aktif, 9 sampai 15 angka.";
  if (d.caraUkur === "badan") {
    const tampil = barisTampil(d.ukuranBadan, wajib);
    const ukuran =
      galatUkuran(tampil, wajib) ??
      (keUkuran(tampil).length === 0
        ? "Isi ukuran badan, atau pilih diukur di tempat jahit."
        : null);
    if (ukuran) g.ukuran = ukuran;
  }
  if (d.caraUkur === "ditempat") {
    const jadwal = galatJadwalUkur(d.jadwalUkur, tanggalWib());
    if (jadwal) g.jadwal = jadwal;
  }
  const kirim = alamatKirimDari(d, pemesan.alamat);
  if (kirim && !alamatLengkap(kirim)) g.alamat = galatAlamat(kirim);
  if (sumberTagihan(d, pemesan.alamat) === "lain" && !alamatLengkap(d.alamatPenagihan)) {
    g.alamatPenagihan = galatAlamat(d.alamatPenagihan);
  }
  return g;
}

const MAKS_ITEM = 20;

export function FormPemesanan({
  draf,
  ubah,
  baris,
  produk,
  profil,
  pemesan,
  wajib,
  galat,
  onLanjut,
}: {
  draf: Draf;
  ubah: (ubahan: Partial<Draf>) => void;
  baris: BarisPesan[];
  produk: ProdukPesan[];
  profil: ProfilUkuran[];
  pemesan: Pemesan;
  /** Titik ukur yang harus diisi untuk model yang dipilih. */
  wajib: string[];
  galat: GalatPemesanan;
  onLanjut: () => void;
}) {
  const { toko } = usePengaturan();
  const [pilihTerbuka, setPilihTerbuka] = useState(baris.length === 0);
  const [kategori, setKategori] = useState<string | null>(null);
  const daftarKategori = [...new Set(produk.map((p) => p.kategori).filter(Boolean))];
  const tampil = kategori ? produk.filter((p) => p.kategori === kategori) : produk;

  const items: ItemDraf[] = baris.map(({ kunci, productId, ukuran, warna, jumlah }) => ({
    kunci,
    productId,
    ukuran,
    warna,
    jumlah,
  }));
  const simpanItems = (baru: ItemDraf[]) => ubah({ items: baru });
  const ubahItem = (kunci: string, ubahan: Partial<ItemDraf>) =>
    simpanItems(items.map((i) => (i.kunci === kunci ? { ...i, ...ubahan } : i)));
  const tambah = (p: ProdukPesan) => {
    const terpakai = items.filter((i) => i.productId === p.id).map((i) => i.ukuran);
    const ukuran = p.ukuran.find((u) => !terpakai.includes(u)) ?? null;
    simpanItems([...items, { kunci: kunciBaru(), productId: p.id, ukuran, warna: p.warna[0] ?? null, jumlah: 1 }]);
  };

  const alamatKirim = alamatKirimDari(draf, pemesan.alamat);
  const alamatTerisi = alamatKirim !== null && alamatLengkap(alamatKirim);

  return (
    <form
      noValidate
      className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-12"
      onSubmit={(e) => {
        e.preventDefault();
        onLanjut();
      }}
    >
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8">
        {/* 1. Metode pengiriman: dipilih lebih dulu agar jelas perlu alamat atau tidak */}
        <section aria-labelledby="judul-metode-kirim">
          <h2 id="judul-metode-kirim" className="mb-3 font-serif text-2xl font-semibold text-ink">
            Metode pengiriman
          </h2>
          <div className="overflow-hidden rounded-kartu border border-line bg-panel divide-y divide-line">
            <label
              className={cn(
                "flex cursor-pointer items-start justify-between gap-4 p-4 transition-colors",
                draf.pengambilan === "kirim" ? "bg-linen/60" : "bg-white hover:bg-paper"
              )}
            >
              <span className="flex items-start gap-3">
                <input
                  type="radio"
                  name="pengambilan"
                  value="kirim"
                  checked={draf.pengambilan === "kirim"}
                  onChange={() => ubah({ pengambilan: "kirim" })}
                  className="mt-1 size-4 accent-olive-deep"
                />
                <span>
                  <span className="block text-sm font-semibold text-ink">
                    Kirim ke alamat (Ekspedisi Reguler)
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    Estimasi 2–3 hari kerja setelah pesanan selesai dijahit. Belum termasuk ongkos kirim.
                  </span>
                </span>
              </span>
            </label>

            <label
              className={cn(
                "flex cursor-pointer items-start justify-between gap-4 p-4 transition-colors",
                draf.pengambilan === "ambil" ? "bg-linen/60" : "bg-white hover:bg-paper"
              )}
            >
              <span className="flex items-start gap-3">
                <input
                  type="radio"
                  name="pengambilan"
                  value="ambil"
                  checked={draf.pengambilan === "ambil"}
                  onChange={() => ubah({ pengambilan: "ambil" })}
                  className="mt-1 size-4 accent-olive-deep"
                />
                <span>
                  <span className="block text-sm font-semibold text-ink">
                    Ambil langsung di butik Koes Busana
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">{toko.ringkas}</span>
                </span>
              </span>
              <span className="text-sm font-semibold text-olive-deep">Gratis</span>
            </label>
          </div>

        </section>

        {/* 2. Produk dipesan (ringkas & dapat diubah) */}
        <section aria-labelledby="judul-produk-dipesan" className="rounded-panel border border-line bg-panel p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="judul-produk-dipesan" className="font-serif text-lg font-semibold text-ink">
                Model dipilih
              </h2>
              <p className="text-xs text-muted">
                {baris.length} model · {baris.reduce((n, b) => n + b.jumlah, 0)} potong
              </p>
            </div>
            <Tombol
              type="button"
              varian="garis"
              onClick={() => setPilihTerbuka(!pilihTerbuka)}
              aria-expanded={pilihTerbuka}
              className="min-h-9 px-3.5 py-1.5 text-xs"
            >
              <Plus aria-hidden className="size-3.5" />
              {pilihTerbuka ? "Tutup katalog" : baris.length === 0 ? "Pilih model" : "Ubah / tambah model"}
            </Tombol>
          </div>

          {galat.produk && (
            <Pesan nada="galat" className="mt-3">
              {galat.produk}
            </Pesan>
          )}

          {baris.length > 0 && (
            <ul className="mt-4 divide-y divide-line border-t border-line">
              {baris.map((b) => (
                <li key={b.kunci} className="grid gap-3 py-3.5">
                  <div className="flex items-start gap-3">
                    <span className="relative h-14 w-12 shrink-0 overflow-hidden rounded-badge bg-beige-3">
                      {b.produk.foto && (
                        <Image src={b.produk.foto} alt="" fill sizes="48px" className="object-cover" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-serif text-base font-semibold text-ink">{b.produk.nama}</p>
                      <p className="text-xs text-muted">
                        {[b.produk.kategori, b.warna].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-ink">
                      {b.produk.harga ? formatRupiah(b.produk.harga * b.jumlah) : "Konsultasi"}
                    </p>
                    <button
                      type="button"
                      aria-label={`Hapus ${b.produk.nama}${b.ukuran ? ` ukuran ${b.ukuran}` : ""}`}
                      onClick={() => simpanItems(items.filter((i) => i.kunci !== b.kunci))}
                      className="-mr-1 grid size-9 shrink-0 place-items-center rounded-tombol text-muted hover:bg-linen hover:text-ink"
                    >
                      <X aria-hidden className="size-4" />
                    </button>
                  </div>
                  {b.produk.warna.length > 1 && (
                    <PilihWarna
                      pilihan={b.produk.warna}
                      nilai={b.warna}
                      onUbah={(warna) => ubahItem(b.kunci, { warna })}
                    />
                  )}
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    {draf.caraUkur !== "standar" ? (
                      <span className="text-sm text-muted">{labelCaraUkur[draf.caraUkur]}</span>
                    ) : b.produk.ukuran.length > 0 ? (
                      <PilihUkuran
                        label="Ukuran"
                        pilihan={b.produk.ukuran}
                        nilai={b.ukuran}
                        onUbah={(ukuran) => ubahItem(b.kunci, { ukuran })}
                      />
                    ) : (
                      <span className="text-xs text-muted">Tanpa pilihan ukuran</span>
                    )}
                    <PengaturJumlah
                      label={`Jumlah ${b.produk.nama}`}
                      nilai={b.jumlah}
                      onUbah={(jumlah) => ubahItem(b.kunci, { jumlah })}
                    />
                  </div>
                  {draf.caraUkur === "standar" && (
                    <TabelUkuran tabel={b.produk.tabelUkuran} terpilih={b.ukuran} />
                  )}
                </li>
              ))}
            </ul>
          )}

          {pilihTerbuka && (
            <div className="mt-4 border-t border-line pt-4">
              <div role="group" aria-label="Saring kategori" className="mb-3 flex flex-wrap gap-2">
                {[null, ...daftarKategori].map((k) => (
                  <button
                    key={k ?? "semua"}
                    type="button"
                    aria-pressed={kategori === k}
                    onClick={() => setKategori(k)}
                    className="min-h-9 rounded-full border border-line-strong px-3.5 text-xs aria-pressed:border-olive-deep aria-pressed:bg-olive-deep aria-pressed:font-semibold aria-pressed:text-paper"
                  >
                    {k ?? "Semua"}
                  </button>
                ))}
              </div>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {tampil.map((p) => {
                  const terpilih = items.filter((i) => i.productId === p.id);
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        aria-pressed={terpilih.length > 0}
                        disabled={terpilih.length === 0 && items.length >= MAKS_ITEM}
                        onClick={() =>
                          terpilih.length > 0
                            ? simpanItems(items.filter((i) => i.productId !== p.id))
                            : tambah(p)
                        }
                        className={cn(
                          "flex w-full items-center gap-3 rounded-kartu border p-2.5 text-left transition-colors",
                          terpilih.length > 0
                            ? "border-olive-deep bg-sage"
                            : "border-line bg-white hover:border-ink"
                        )}
                      >
                        <span className="relative h-14 w-12 shrink-0 overflow-hidden rounded-badge bg-beige-3">
                          {p.foto && (
                            <Image src={p.foto} alt="" fill sizes="48px" className="object-cover" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink">{p.nama}</span>
                          <span className="block truncate text-xs text-muted">
                            {[p.kategori, p.ukuran.join(", ")].filter(Boolean).join(" · ")}
                          </span>
                          <span className="mt-0.5 block text-xs font-semibold text-ink">
                            {p.harga ? formatRupiah(p.harga) : "Harga konsultasi"}
                          </span>
                        </span>
                        <span
                          aria-hidden
                          className={cn(
                            "grid size-5 shrink-0 place-items-center rounded-badge border",
                            terpilih.length > 0
                              ? "border-olive-deep bg-olive-deep text-paper"
                              : "border-line-strong bg-white"
                          )}
                        >
                          {terpilih.length > 0 && <Check className="size-3.5" />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>

        {/* 3. Cara menentukan ukuran */}
        <BagianCaraUkur draf={draf} ubah={ubah} baris={baris} profil={profil} wajib={wajib} galat={galat} />

        {/* 4. Pengantaran */}
        <BagianPengantaran
          draf={draf}
          ubah={ubah}
          pemesan={pemesan}
          galat={{ nama: galat.nama, noWhatsapp: galat.noWhatsapp, alamat: galat.alamat }}
        />

        {/* 5. Alamat penagihan */}
        <BagianPenagihan draf={draf} ubah={ubah} pemesan={pemesan} galat={galat.alamatPenagihan} />

        {/* Tombol Lanjut */}
        <div>
          <Tombol type="submit" className="min-h-12 w-full text-base">
            Lanjut ke Metode Pembayaran
          </Tombol>
          <p className="mt-3 text-xs text-muted">
            <Link href="/syarat" className="underline underline-offset-4 hover:text-ink">
              Ketentuan dan kebijakan
            </Link>
          </p>
        </div>
      </div>

      {/* Ringkasan di sebelah kanan */}
      <RingkasanPesan
        baris={baris}
        pakaiUkuranStandar={draf.caraUkur === "standar"}
        mode="form"
        pengambilan={draf.pengambilan}
        alamatTerisi={alamatTerisi}

      />
    </form>
  );
}
