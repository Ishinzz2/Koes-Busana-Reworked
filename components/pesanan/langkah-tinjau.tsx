"use client";

import { Pesan } from "@/components/ui/halaman";
import { Baris, JudulKartu, Kartu } from "@/components/ui/kartu";
import { Tombol, TombolTautan } from "@/components/ui/tombol";
import { formatRupiah } from "@/lib/format";
import { toko } from "@/lib/site";
import type { Draf } from "./draf";
import type { BarisPesan } from "./pemesanan";
import { FotoKecil, RingkasanPesan } from "./ringkasan";
import { keUkuran } from "./ukuran-badan";

export function LangkahTinjau({
  draf,
  baris,
  masuk,
  memuat,
  galat,
  onUbah,
  onSimpan,
}: {
  draf: Draf;
  baris: BarisPesan[];
  masuk: boolean;
  memuat: boolean;
  galat: string | null;
  onUbah: (langkah: 1 | 2) => void;
  onSimpan: () => void;
}) {
  const ukuran = keUkuran(draf.ukuranBadan);
  const a = draf.alamatKirim;
  const ubah = (langkah: 1 | 2, apa: string) => (
    <button
      type="button"
      onClick={() => onUbah(langkah)}
      aria-label={`Ubah ${apa}`}
      className="-my-3 min-h-11 text-sm font-semibold underline"
    >
      Ubah
    </button>
  );

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_24rem]">
      <div className="grid gap-5">
        <Kartu>
          <JudulKartu aksi={ubah(1, "produk")}>Produk</JudulKartu>
          <ul className="grid gap-4">
            {baris.map((b) => (
              <li key={b.kunci} className="flex items-center gap-3 text-sm">
                <FotoKecil src={b.produk.foto} />
                <div className="flex-1">
                  <p className="font-semibold">{b.produk.nama}</p>
                  <p className="text-muted">
                    {[b.produk.kategori, b.ukuran, `${b.jumlah} potong`].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <p className="font-semibold">
                  {b.produk.harga ? formatRupiah(b.produk.harga * b.jumlah) : "Konsultasi"}
                </p>
              </li>
            ))}
          </ul>
        </Kartu>
        <Kartu>
          <JudulKartu aksi={ubah(2, "data pemesan")}>Data pemesan</JudulKartu>
          <dl>
            <Baris label="Nama">{draf.namaPemesan}</Baris>
            <Baris label="WhatsApp">{draf.noWhatsapp}</Baris>
            <Baris label="Pengambilan">
              {draf.pengambilan === "ambil"
                ? `Ambil di tempat, ${toko.alamat}`
                : `${a.jalan}, ${a.kecamatan}, ${a.kota}, ${a.provinsi} ${a.kodePos}`}
            </Baris>
            {draf.catatan.trim() && <Baris label="Catatan">{draf.catatan}</Baris>}
          </dl>
        </Kartu>
        <Kartu>
          <JudulKartu aksi={ubah(2, "ukuran badan")}>Ukuran badan</JudulKartu>
          {ukuran.length > 0 ? (
            <dl className="grid gap-x-10 sm:grid-cols-2">
              {ukuran.map((u, i) => (
                <Baris key={i} label={u.namaUkuran}>
                  {u.nilai.toLocaleString("id-ID")} {u.satuan}
                </Baris>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-muted">
              Tidak diisi. Kami akan menanyakannya lewat WhatsApp bila model ini membutuhkannya.
            </p>
          )}
        </Kartu>
      </div>

      <RingkasanPesan baris={baris} daftar={false}>
        {galat && (
          <Pesan nada="galat" className="mb-4">
            {galat}
          </Pesan>
        )}
        <div className="grid gap-2">
          {masuk ? (
            <Tombol memuat={memuat} onClick={onSimpan}>
              Simpan pesanan
            </Tombol>
          ) : (
            <>
              <p className="mb-1 text-sm">
                Masuk dulu agar pesanan tersimpan di akunmu. Isian di halaman ini tidak hilang.
              </p>
              <TombolTautan href="/masuk?lanjut=/pesanan">Masuk untuk menyimpan</TombolTautan>
              <TombolTautan href="/daftar?lanjut=/pesanan" varian="garis">
                Buat akun
              </TombolTautan>
            </>
          )}
          <Tombol varian={masuk ? "garis" : "polos"} onClick={() => onUbah(2)} disabled={memuat}>
            Kembali
          </Tombol>
        </div>
      </RingkasanPesan>
    </div>
  );
}
