"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Check, ChevronDown, HelpCircle, Plus, X } from "lucide-react";
import { Pesan } from "@/components/ui/halaman";
import { Area, Isian, Pilihan, kelasIsian } from "@/components/ui/isian";
import { PengaturJumlah } from "@/components/ui/pengatur-jumlah";
import { PilihUkuran } from "@/components/ui/pilih-ukuran";
import { Tombol } from "@/components/ui/tombol";
import { labelHubungan } from "@/lib/admin-labels";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import type { ProfilUkuran } from "@/lib/profil-ukuran";
import { toko } from "@/lib/site";
import type { Alamat } from "@/lib/tipe";
import { kunciBaru, type Draf, type ItemDraf } from "./draf";
import type { BarisPesan, ProdukPesan } from "./pemesanan";
import { RingkasanPesan } from "./ringkasan";
import { EditorUkuran, dariProfil, galatUkuran } from "./ukuran-badan";

export type GalatPemesanan = Partial<
  Record<"produk" | "namaPemesan" | "noWhatsapp" | "ukuran" | keyof Alamat, string>
>;

/** Validasi cepat di browser; server tetap memeriksa ulang semuanya. */
export function galatPemesanan(d: Draf): GalatPemesanan {
  const g: GalatPemesanan = {};
  if (d.items.length === 0) g.produk = "Pilih minimal satu produk sebelum lanjut.";
  const namaGabung = `${d.namaDepan} ${d.namaBelakang}`.trim() || d.namaPemesan.trim();
  if (namaGabung.length < 2) g.namaPemesan = "Nama depan wajib diisi.";
  const digit = d.noWhatsapp.replace(/\D/g, "").length;
  if (digit < 9 || digit > 15) g.noWhatsapp = "Isi nomor WhatsApp yang aktif, 9 sampai 15 angka.";
  const ukuran = galatUkuran(d.ukuranBadan);
  if (ukuran) g.ukuran = ukuran;
  if (d.pengambilan === "kirim") {
    const a = d.alamatKirim;
    if (a.jalan.trim().length < 5) g.jalan = "Tulis alamat lengkap (jalan dan nomor rumah).";
    if (a.kecamatan.trim().length < 2) g.kecamatan = "Kecamatan wajib diisi.";
    if (a.kota.trim().length < 2) g.kota = "Kota / kabupaten wajib diisi.";
    if (a.provinsi.trim().length < 2) g.provinsi = "Provinsi wajib diisi.";
    if (!/^\d{5}$/.test(a.kodePos.trim())) g.kodePos = "Kode pos harus 5 angka.";
  }
  return g;
}

const MAKS_ITEM = 20;

const PROVINSI_INDONESIA = [
  "Daerah Khusus Ibukota Jakarta",
  "Banten",
  "Jawa Barat",
  "Jawa Tengah",
  "Daerah Istimewa Yogyakarta",
  "Jawa Timur",
  "Bali",
  "Sumatera Utara",
  "Sumatera Barat",
  "Riau",
  "Sumatera Selatan",
  "Lampung",
  "Kalimantan Barat",
  "Kalimantan Timur",
  "Kalimantan Selatan",
  "Sulawesi Selatan",
  "Sulawesi Utara",
  "Lainnya",
];

export function FormPemesanan({
  draf,
  ubah,
  baris,
  produk,
  profil,
  masuk,
  galat,
  onLanjut,
}: {
  draf: Draf;
  ubah: (ubahan: Partial<Draf>) => void;
  baris: BarisPesan[];
  produk: ProdukPesan[];
  profil: ProfilUkuran[];
  masuk: boolean;
  galat: GalatPemesanan;
  onLanjut: () => void;
}) {
  const [pilihTerbuka, setPilihTerbuka] = useState(baris.length === 0);
  const [ukuranTerbuka, setUkuranTerbuka] = useState(false);
  const [kategori, setKategori] = useState<string | null>(null);
  const daftarKategori = [...new Set(produk.map((p) => p.kategori).filter(Boolean))];
  const tampil = kategori ? produk.filter((p) => p.kategori === kategori) : produk;

  const items: ItemDraf[] = baris.map(({ kunci, productId, ukuran, jumlah }) => ({
    kunci,
    productId,
    ukuran,
    jumlah,
  }));
  const simpanItems = (baru: ItemDraf[]) => ubah({ items: baru });
  const ubahItem = (kunci: string, ubahan: Partial<ItemDraf>) =>
    simpanItems(items.map((i) => (i.kunci === kunci ? { ...i, ...ubahan } : i)));
  const tambah = (p: ProdukPesan) => {
    const terpakai = items.filter((i) => i.productId === p.id).map((i) => i.ukuran);
    const ukuran = p.ukuran.find((u) => !terpakai.includes(u)) ?? null;
    simpanItems([...items, { kunci: kunciBaru(), productId: p.id, ukuran, jumlah: 1 }]);
  };

  const ubahNama = (depan: string, belakang: string) => {
    ubah({
      namaDepan: depan,
      namaBelakang: belakang,
      namaPemesan: `${depan} ${belakang}`.trim(),
    });
  };

  const alamat = (kunci: keyof Alamat) => ({
    value: draf.alamatKirim[kunci],
    galat: galat[kunci],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      ubah({ alamatKirim: { ...draf.alamatKirim, [kunci]: e.target.value } }),
  });

  const alamatTerisi =
    draf.alamatKirim.jalan.trim().length >= 5 &&
    draf.alamatKirim.kota.trim().length >= 2 &&
    /^\d{5}$/.test(draf.alamatKirim.kodePos.trim());

  return (
    <form
      noValidate
      className="grid items-start gap-8 lg:grid-cols-[1fr_26rem] lg:gap-12"
      onSubmit={(e) => {
        e.preventDefault();
        onLanjut();
      }}
    >
      <div className="grid gap-8">
        {/* 1. Kontak */}
        <section aria-labelledby="judul-kontak">
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h2 id="judul-kontak" className="font-serif text-2xl font-semibold text-ink">
              Kontak
            </h2>
            {!masuk && (
              <Link
                href="/masuk?lanjut=/pesanan"
                className="text-sm font-medium text-ink underline underline-offset-4 hover:text-olive-deep"
              >
                Masuk
              </Link>
            )}
          </div>
          <div className="relative">
            <input
              type="text"
              aria-label="Email atau nomor ponsel / WhatsApp"
              placeholder="Email atau nomor ponsel / WhatsApp"
              value={draf.kontak}
              onChange={(e) => {
                const v = e.target.value;
                const digit = v.replace(/\D/g, "");
                ubah({
                  kontak: v,
                  ...(digit.length >= 9 && !v.includes("@") && !draf.noWhatsapp
                    ? { noWhatsapp: v }
                    : {}),
                });
              }}
              className={cn(kelasIsian, "pr-11")}
            />
            <span
              title="Digunakan untuk mengirimkan konfirmasi pesanan dan progres jahitan"
              className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted"
            >
              <HelpCircle aria-hidden className="size-4" />
            </span>
          </div>
          <label className="mt-3 flex items-center gap-2.5 text-xs text-muted">
            <input
              type="checkbox"
              checked={draf.kirimUpdate}
              onChange={(e) => ubah({ kirimUpdate: e.target.checked })}
              className="size-4 rounded-badge border-line-strong accent-olive-deep"
            />
            <span>Kirimi saya email berita, promo, dan update status pesanan</span>
          </label>
        </section>

        {/* 2. Metode pengiriman: dipilih lebih dulu agar jelas perlu alamat atau tidak */}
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
                    Estimasi 2–3 hari kerja. Ongkos kirim ditetapkan admin setelah pesanan masuk.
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

          {draf.pengambilan === "kirim" && !alamatTerisi && (
            <div className="mt-3 rounded-kartu border border-line bg-linen/70 p-4 text-xs leading-relaxed text-muted">
              Masukkan alamat pengiriman Anda untuk melihat opsi ekspedisi yang tersedia, atau pilih
              ambil langsung di butik Koes Busana.
            </div>
          )}
        </section>

        {/* 3. Produk dipesan (ringkas & dapat diubah) */}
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
                      <p className="text-xs text-muted">{b.produk.kategori}</p>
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
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    {b.produk.ukuran.length > 0 ? (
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

        {/* 4. Pengantaran */}
        <section aria-labelledby="judul-pengantaran">
          <h2 id="judul-pengantaran" className="mb-3 font-serif text-2xl font-semibold text-ink">
            Pengantaran
          </h2>
          <div className="grid gap-3.5">
            <Pilihan
              label="Negara/Wilayah"
              value={draf.negara}
              onChange={(e) => ubah({ negara: e.target.value })}
            >
              <option value="Indonesia">Indonesia</option>
              <option value="Malaysia">Malaysia</option>
              <option value="Singapura">Singapura</option>
            </Pilihan>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <Isian
                label="Nama depan"
                placeholder="Nama depan"
                autoComplete="given-name"
                maxLength={40}
                value={draf.namaDepan}
                galat={galat.namaPemesan}
                onChange={(e) => ubahNama(e.target.value, draf.namaBelakang)}
              />
              <Isian
                label="Nama belakang"
                placeholder="Nama belakang"
                autoComplete="family-name"
                maxLength={40}
                value={draf.namaBelakang}
                onChange={(e) => ubahNama(draf.namaDepan, e.target.value)}
              />
            </div>

            {draf.pengambilan === "kirim" && (
              <>
                <Isian
                  label="Alamat lengkap"
                  placeholder="Nama jalan, nomor rumah, RT/RW"
                  autoComplete="street-address"
                  maxLength={200}
                  {...alamat("jalan")}
                />
                <Isian
                  label="Apartemen, suite, patokan, dsb. (opsional)"
                  placeholder="Patokan atau detail tambahan (opsional)"
                  maxLength={120}
                  value={draf.patokan}
                  onChange={(e) => ubah({ patokan: e.target.value })}
                />
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <Isian
                    label="Kota / Kabupaten"
                    placeholder="Kota / Kabupaten"
                    autoComplete="address-level2"
                    maxLength={80}
                    {...alamat("kota")}
                  />
                  <Isian
                    label="Kecamatan"
                    placeholder="Kecamatan"
                    maxLength={80}
                    {...alamat("kecamatan")}
                  />
                </div>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <Pilihan
                    label="Provinsi"
                    autoComplete="address-level1"
                    value={
                      PROVINSI_INDONESIA.includes(draf.alamatKirim.provinsi)
                        ? draf.alamatKirim.provinsi
                        : "Lainnya"
                    }
                    galat={galat.provinsi}
                    onChange={(e) =>
                      ubah({ alamatKirim: { ...draf.alamatKirim, provinsi: e.target.value } })
                    }
                  >
                    {PROVINSI_INDONESIA.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </Pilihan>
                  <Isian
                    label="Kode pos"
                    placeholder="Kode pos (5 angka)"
                    autoComplete="postal-code"
                    inputMode="numeric"
                    maxLength={5}
                    {...alamat("kodePos")}
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="isian-wa" className="mb-1.5 block text-sm leading-5 font-semibold">
                Nomor telepon / WhatsApp
              </label>
              <div className="relative">
                <input
                  id="isian-wa"
                  type="tel"
                  autoComplete="tel"
                  maxLength={20}
                  placeholder="0812 3456 7890"
                  aria-invalid={galat.noWhatsapp ? true : undefined}
                  value={draf.noWhatsapp}
                  onChange={(e) => ubah({ noWhatsapp: e.target.value })}
                  className={cn(kelasIsian, "pr-11")}
                />
                <span
                  title="Nomor WhatsApp aktif untuk konfirmasi ukuran dan progres jahitan"
                  className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted"
                >
                  <HelpCircle aria-hidden className="size-4" />
                </span>
              </div>
              {galat.noWhatsapp && (
                <p className="mt-1.5 text-sm text-clay-deep">{galat.noWhatsapp}</p>
              )}
            </div>

            <label className="mt-1 flex items-center gap-2.5 text-xs text-muted">
              <input
                type="checkbox"
                checked={draf.simpanInfo}
                onChange={(e) => ubah({ simpanInfo: e.target.checked })}
                className="size-4 rounded-badge border-line-strong accent-olive-deep"
              />
              <span>Simpan informasi ini untuk pemesanan berikutnya</span>
            </label>
          </div>
        </section>

        {/* Ukuran badan & catatan model (opsional, dapat dibuka tutup agar ringkas) */}
        <section className="rounded-panel border border-line bg-panel">
          <button
            type="button"
            aria-expanded={ukuranTerbuka}
            onClick={() => setUkuranTerbuka(!ukuranTerbuka)}
            className="flex w-full items-center justify-between gap-4 p-5 text-left"
          >
            <div>
              <span className="block font-serif text-lg font-semibold text-ink">
                Ukuran badan & catatan jahit
              </span>
              <span className="block text-xs text-muted">
                Opsional — isi bila ingin ukuran custom atau catatan khusus untuk penjahit
              </span>
            </div>
            <ChevronDown
              aria-hidden
              className={cn(
                "size-5 shrink-0 text-muted transition-transform",
                ukuranTerbuka && "rotate-180"
              )}
            />
          </button>

          <div
            className={cn(
              "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
              ukuranTerbuka ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            )}
          >
            <div className="overflow-hidden">
              <div className="grid gap-5 border-t border-line p-5">
                {profil.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                      Pakai profil tersimpan
                    </p>
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {profil.map((p) => (
                        <li
                          key={p._id}
                          className="flex items-center justify-between gap-3 rounded-kartu border border-line bg-white p-3 text-sm"
                        >
                          <div>
                            <p className="font-semibold text-ink">{p.namaPemakai}</p>
                            <p className="text-xs text-muted">
                              {labelHubungan[p.hubungan]} · {p.ukuran.length} ukuran
                            </p>
                          </div>
                          <Tombol
                            type="button"
                            varian="garis"
                            className="min-h-9 px-3 text-xs"
                            onClick={() => ubah({ ukuranBadan: dariProfil(p.ukuran) })}
                          >
                            Pakai
                          </Tombol>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <EditorUkuran
                  baris={draf.ukuranBadan}
                  onUbah={(ukuranBadan) => ubah({ ukuranBadan })}
                />

                {galat.ukuran && (
                  <div data-galat tabIndex={-1} className="outline-none">
                    <Pesan nada="galat">{galat.ukuran}</Pesan>
                  </div>
                )}

                <Area
                  label="Catatan model (opsional)"
                  maxLength={1000}
                  placeholder="Misalnya lengan panjang, kancing kayu, warna natural"
                  value={draf.catatan}
                  onChange={(e) => ubah({ catatan: e.target.value })}
                />
              </div>
            </div>
          </div>
        </section>

        {/* 5. Alamat penagihan */}
        <section aria-labelledby="judul-penagihan">
          <h2 id="judul-penagihan" className="mb-3 font-serif text-2xl font-semibold text-ink">
            Alamat penagihan
          </h2>
          <div className="overflow-hidden rounded-kartu border border-line bg-panel divide-y divide-line">
            <label
              className={cn(
                "flex cursor-pointer items-center gap-3 p-4 transition-colors",
                draf.alamatPenagihanSama ? "bg-linen/60" : "bg-white hover:bg-paper"
              )}
            >
              <input
                type="radio"
                name="penagihan"
                checked={draf.alamatPenagihanSama}
                onChange={() => ubah({ alamatPenagihanSama: true })}
                className="size-4 accent-olive-deep"
              />
              <span className="text-sm font-medium text-ink">Sama dengan alamat pengiriman</span>
            </label>

            <label
              className={cn(
                "flex cursor-pointer items-center gap-3 p-4 transition-colors",
                !draf.alamatPenagihanSama ? "bg-linen/60" : "bg-white hover:bg-paper"
              )}
            >
              <input
                type="radio"
                name="penagihan"
                checked={!draf.alamatPenagihanSama}
                onChange={() => ubah({ alamatPenagihanSama: false })}
                className="size-4 accent-olive-deep"
              />
              <span className="text-sm font-medium text-ink">Pakai alamat penagihan lain</span>
            </label>
          </div>

          {!draf.alamatPenagihanSama && (
            <div className="mt-3">
              <Isian
                label="Alamat penagihan"
                placeholder="Masukkan alamat lengkap untuk penagihan"
                value={draf.alamatPenagihan}
                onChange={(e) => ubah({ alamatPenagihan: e.target.value })}
              />
            </div>
          )}
        </section>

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
        mode="form"
        pengambilan={draf.pengambilan}
        alamatTerisi={alamatTerisi}
        kodeDiskon={draf.kodeDiskon}
        onUbahDiskon={(kodeDiskon) => ubah({ kodeDiskon })}
      />
    </form>
  );
}
