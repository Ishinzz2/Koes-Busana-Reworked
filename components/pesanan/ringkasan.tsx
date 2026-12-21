"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { Scissors } from "lucide-react";
import { Lencana } from "@/components/ui/lencana";
import { Tombol } from "@/components/ui/tombol";
import { formatRupiah, tanggalWib } from "@/lib/format";
import { waLink, whatsappNumber } from "@/lib/site";
import { ONGKIR_REGULER, jumlahDPDari } from "@/lib/tagihan";
import type { BarisPesan } from "./pemesanan";

export function FotoKecil({ src, jumlah }: { src?: string | null; jumlah?: number }) {
  return (
    <div className="relative h-14 w-14 shrink-0">
      <div className="relative h-full w-full overflow-hidden rounded-tombol border border-line bg-beige-3">
        {src && <Image src={src} alt="" fill sizes="56px" className="object-cover" />}
      </div>
      {typeof jumlah === "number" && jumlah > 0 && (
        <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-olive-deep text-[11px] font-semibold text-paper">
          {jumlah}
        </span>
      )}
    </div>
  );
}

export const totalPerkiraan = (baris: BarisPesan[]) =>
  baris.reduce((n, b) => n + (b.produk.harga ?? 0) * b.jumlah, 0);

const PESAN_WA_CUSTOM =
  "Halo Koes Busana, saya ingin konsultasi ukuran khusus, bahan, atau model custom.";

export function RingkasanPesan({
  baris,
  children,
  mode = "form",
  pengambilan = "kirim",
  alamatTerisi = false,
  skemaPembayaran = "lunas",
  pakaiUkuranStandar = true,
  kodeDiskon = "",
  onUbahDiskon,
}: {
  baris: BarisPesan[];
  children?: ReactNode;
  mode?: "form" | "invoice";
  pengambilan?: "ambil" | "kirim";
  alamatTerisi?: boolean;
  skemaPembayaran?: "lunas" | "dp";
  /** False bila memakai ukuran badan: label S/M/L tidak ditampilkan. */
  pakaiUkuranStandar?: boolean;
  kodeDiskon?: string;
  onUbahDiskon?: (kode: string) => void;
}) {
  const [infoDiskon, setInfoDiskon] = useState<string | null>(null);
  const subtotal = totalPerkiraan(baris);
  const adaKonsultasi = baris.some((b) => b.produk.harga === null);
  const pengerjaan = [...new Set(baris.map((b) => b.produk.pengerjaan).filter(Boolean))];
  const estimasiJahit = pengerjaan.length === 1 ? pengerjaan[0]! : "5 – 7 hari kerja";

  const ongkir =
    pengambilan === "kirim" && (mode === "invoice" || alamatTerisi) ? ONGKIR_REGULER : 0;
  const totalDenganOngkir = subtotal > 0 ? subtotal + ongkir : 0;
  const nominalBayar =
    totalDenganOngkir > 0
      ? skemaPembayaran === "dp"
        ? jumlahDPDari(totalDenganOngkir)
        : totalDenganOngkir
      : 0;

  const waHref = whatsappNumber
    ? waLink(PESAN_WA_CUSTOM)
    : `https://wa.me/?text=${encodeURIComponent(PESAN_WA_CUSTOM)}`;

  const kodeInvoice = `INV-KB-${tanggalWib().replaceAll("-", "")}`;

  function terapkanDiskon() {
    if (!kodeDiskon.trim()) {
      setInfoDiskon("Masukkan kode diskon terlebih dahulu.");
      return;
    }
    setInfoDiskon("Kode diskon tidak ditemukan atau belum berlaku untuk pesanan ini.");
  }

  return (
    <aside className="rounded-panel border border-line bg-linen/70 p-5 md:p-6 lg:sticky lg:top-24">
      {mode === "invoice" && (
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-line pb-4">
          <h2 className="font-serif text-xl font-semibold text-ink">Ringkasan invoice</h2>
          <Lencana nada="linen">{kodeInvoice}</Lencana>
        </div>
      )}

      {baris.length === 0 ? (
        <p className="mb-4 text-sm text-muted">Belum ada produk yang dipilih.</p>
      ) : (
        <ul className="grid gap-3.5 pb-4">
          {baris.map((b) => (
            <li key={b.kunci} className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3.5">
                <FotoKecil src={b.produk.foto} jumlah={b.jumlah} />
                <div className="min-w-0">
                  <p className="truncate font-serif text-base font-semibold text-ink">
                    {b.produk.nama}
                  </p>
                  <p className="text-xs text-muted">
                    {[pakaiUkuranStandar && b.ukuran ? `Ukuran ${b.ukuran}` : null, b.produk.kategori]
                      .filter(Boolean)
                      .join(" / ") || `${b.jumlah} potong`}
                  </p>
                </div>
              </div>
              <p className="shrink-0 pt-0.5 text-sm font-semibold text-ink">
                {b.produk.harga ? formatRupiah(b.produk.harga * b.jumlah) : "Konsultasi"}
              </p>
            </li>
          ))}
        </ul>
      )}

      {mode === "form" && (
        <>
          {/* Kotak Konsultasi Custom via WhatsApp */}
          <div className="mb-4 rounded-kartu border border-line bg-panel p-4">
            <p className="mb-2.5 text-xs text-muted">
              Butuh ukuran khusus, ganti bahan, atau model custom?
            </p>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-tombol border border-line-strong bg-white px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-paper"
            >
              <Scissors aria-hidden className="size-4 text-olive-deep" />
              Konsultasi Custom via WhatsApp
            </a>
            <p className="mt-2 text-xs text-muted">
              Anda akan diarahkan langsung ke chat WhatsApp penjahit Koes Busana.
            </p>
          </div>

          {/* Kode Diskon */}
          <div className="mb-5">
            <div className="flex gap-2">
              <input
                type="text"
                aria-label="Kode diskon"
                placeholder="Kode diskon"
                value={kodeDiskon}
                onChange={(e) => {
                  onUbahDiskon?.(e.target.value);
                  if (infoDiskon) setInfoDiskon(null);
                }}
                className="min-h-11 min-w-0 flex-1 rounded-tombol border border-line-strong bg-white px-3.5 text-sm text-ink placeholder:text-muted"
              />
              <Tombol
                type="button"
                varian="garis"
                onClick={terapkanDiskon}
                className="min-h-11 bg-beige-2 px-5 hover:bg-beige-1"
              >
                Pakai
              </Tombol>
            </div>
            {infoDiskon && <p className="mt-1.5 text-xs text-muted">{infoDiskon}</p>}
          </div>
        </>
      )}

      {/* Rincian Biaya */}
      <dl className="grid gap-2 border-t border-line pt-4 text-sm">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-muted">{mode === "invoice" ? "Subtotal produk" : "Subtotal"}</dt>
          <dd className="font-medium text-ink">
            {subtotal > 0 ? formatRupiah(subtotal) : "Harga konsultasi"}
          </dd>
        </div>

        {mode === "invoice" ? (
          <>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-muted">
                {pengambilan === "ambil" ? "Pengambilan (Butik)" : "Ongkos kirim (Reguler)"}
              </dt>
              <dd className="font-medium text-ink">
                {pengambilan === "ambil" ? "Gratis" : formatRupiah(ONGKIR_REGULER)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-muted">Estimasi pengerjaan</dt>
              <dd className="font-medium text-ink">{estimasiJahit}</dd>
            </div>
            {/* Model konsultasi belum bisa dibayar, jadi skema belum dipilih. */}
            {!adaKonsultasi && (
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-muted">Skema pembayaran</dt>
                <dd className="font-semibold text-ink">
                  {skemaPembayaran === "dp" ? "DP (50%)" : "Lunas (100%)"}
                </dd>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-muted">Estimasi jahit / persiapan</dt>
              <dd className="font-medium text-ink">{estimasiJahit}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-muted">Pengiriman</dt>
              <dd className="text-right text-muted">
                {pengambilan === "ambil"
                  ? "Ambil di butik (Gratis)"
                  : alamatTerisi
                    ? formatRupiah(ONGKIR_REGULER)
                    : "Masukkan alamat pengiriman"}
              </dd>
            </div>
          </>
        )}
      </dl>

      <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-line pt-4">
        <span className="text-base font-semibold text-ink">
          {adaKonsultasi ? "Total sementara" : mode === "invoice" ? "Total bayar" : "Total"}
        </span>
        <div className="flex items-baseline gap-2 text-right">
          {totalDenganOngkir > 0 && <span className="text-xs font-medium text-muted">IDR</span>}
          <span className="font-serif text-2xl font-semibold text-ink">
            {totalDenganOngkir > 0
              ? formatRupiah(mode === "invoice" && !adaKonsultasi ? nominalBayar : totalDenganOngkir)
              : "Konsultasi"}
          </span>
        </div>
      </div>

      {adaKonsultasi && (
        <p className="mt-2 text-xs text-muted">
          Belum termasuk model berharga konsultasi. Harganya ditetapkan admin setelah pesanan masuk, baru kamu membayar.
        </p>
      )}

      {mode === "invoice" && (
        <div className="mt-5 rounded-kartu border border-line bg-panel p-4 text-xs leading-relaxed text-muted">
          <p className="font-semibold text-ink">Jaminan Penjahitan Koes Busana</p>
          <p className="mt-1">
            Progres jahitan (pemotongan kain, penjahitan, hingga resi kirim) akan dikirimkan otomatis
            melalui WhatsApp Anda.
          </p>
        </div>
      )}

      {children && <div className="mt-5">{children}</div>}
    </aside>
  );
}
