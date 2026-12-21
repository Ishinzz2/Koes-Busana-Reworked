"use client";

import { useState } from "react";
import { ArrowLeft, QrCode } from "lucide-react";
import { Lencana } from "@/components/ui/lencana";
import { Tombol, TombolTautan } from "@/components/ui/tombol";
import { cn } from "@/lib/cn";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { labelCaraUkur } from "@/lib/ukuran";
import { rekening, toko } from "@/lib/site";
import { jumlahDPDari } from "@/lib/tagihan";
import type { Draf } from "./draf";
import { LABEL_METODE } from "./instruksi-bayar";
import { KonfirmasiPesanan } from "./konfirmasi-pesanan";
import type { BarisPesan } from "./pemesanan";
import { ONGKIR_REGULER, RingkasanPesan, totalPerkiraan } from "./ringkasan";

export function MetodeBayar({
  draf,
  ubah,
  baris,
  masuk,
  memuat,
  galat,
  onUbah,
  onSimpan,
  onBatal,
}: {
  draf: Draf;
  ubah: (ubahan: Partial<Draf>) => void;
  baris: BarisPesan[];
  masuk: boolean;
  memuat: boolean;
  galat: string | null;
  onUbah: () => void;
  onSimpan: () => void;
  onBatal: () => void;
}) {
  const [konfirmasi, setKonfirmasi] = useState(false);
  const a = draf.alamatKirim;
  const subtotal = totalPerkiraan(baris);
  const ongkir = draf.pengambilan === "kirim" ? ONGKIR_REGULER : 0;
  const total = subtotal > 0 ? subtotal + ongkir : 0;
  const dp = total > 0 ? jumlahDPDari(total) : 0;
  const sisa = total > 0 ? total - dp : 0;
  const nominalBayar = draf.skemaPembayaran === "dp" ? dp : total;

  const alamatRingkas =
    draf.pengambilan === "ambil"
      ? toko.alamatLengkap
      : [a.jalan, a.kecamatan, a.kota, a.provinsi, a.kodePos].filter(Boolean).join(", ");

  const kontakRingkas = [
    draf.kontak && draf.kontak !== draf.noWhatsapp ? draf.kontak : null,
    draf.namaPemesan || `${draf.namaDepan} ${draf.namaBelakang}`.trim(),
    draf.noWhatsapp,
  ]
    .filter(Boolean)
    .join(" · ");

  const ukuranRingkas =
    draf.caraUkur === "ditempat"
      ? `${labelCaraUkur.ditempat} · ${formatTanggal(draf.jadwalUkur.tanggal)}, ${draf.jadwalUkur.jam}`
      : labelCaraUkur[draf.caraUkur];

  const pengirimanRingkas =
    draf.pengambilan === "ambil"
      ? "Ambil di butik Koes Busana · Gratis"
      : `Ekspedisi Reguler (Estimasi 2–3 hari) · ${formatRupiah(ONGKIR_REGULER)}`;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_26rem] lg:gap-12">
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8">
        {/* Ringkasan data pengantaran */}
        <section
          aria-label="Ringkasan data pengiriman"
          className="overflow-hidden rounded-panel border border-line bg-panel divide-y divide-line"
        >
          <BarisUbah label="Kontak" nilai={kontakRingkas} onUbah={onUbah} />
          <BarisUbah label="Kirim ke" nilai={alamatRingkas} onUbah={onUbah} />
          <BarisUbah label="Ukuran" nilai={ukuranRingkas} onUbah={onUbah} />
          <BarisUbah label="Pengiriman" nilai={pengirimanRingkas} onUbah={onUbah} />
        </section>

        {/* Skema pembayaran */}
        <section aria-labelledby="judul-skema">
          <h2 id="judul-skema" className="mb-3 font-serif text-2xl font-semibold text-ink">
            Skema pembayaran
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-kartu border p-4 transition-colors",
                draf.skemaPembayaran === "lunas"
                  ? "border-olive-deep bg-panel ring-1 ring-olive-deep"
                  : "border-line bg-white hover:border-line-strong"
              )}
            >
              <input
                type="radio"
                name="skemaPembayaran"
                checked={draf.skemaPembayaran === "lunas"}
                onChange={() => ubah({ skemaPembayaran: "lunas" })}
                className="mt-1 size-4 accent-olive-deep"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">Bayar Lunas (100%)</span>
                  {total > 0 && (
                    <span className="text-sm font-semibold text-ink">{formatRupiah(total)}</span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Pelunasan penuh, pesanan langsung masuk antrean jahit tanpa sisa tagihan.
                </p>
              </div>
            </label>

            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-kartu border p-4 transition-colors",
                draf.skemaPembayaran === "dp"
                  ? "border-olive-deep bg-panel ring-1 ring-olive-deep"
                  : "border-line bg-white hover:border-line-strong"
              )}
            >
              <input
                type="radio"
                name="skemaPembayaran"
                checked={draf.skemaPembayaran === "dp"}
                onChange={() => ubah({ skemaPembayaran: "dp" })}
                className="mt-1 size-4 accent-olive-deep"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">Bayar DP (50%)</span>
                  {total > 0 && (
                    <span className="text-sm font-semibold text-ink">{formatRupiah(dp)}</span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Uang muka 50% untuk mulai pengerjaan.
                  {total > 0 ? ` Sisa ${formatRupiah(sisa)} dibayar saat busana selesai.` : ""}
                </p>
              </div>
            </label>
          </div>
        </section>

        {/* Pilih metode pembayaran */}
        <section aria-labelledby="judul-metode">
          <h2 id="judul-metode" className="font-serif text-2xl font-semibold text-ink">
            Pilih metode pembayaran
          </h2>
          <p className="mt-1 mb-4 text-xs text-muted">
            Semua transaksi diamankan dan diverifikasi secara otomatis.
          </p>

          <div className="overflow-hidden rounded-panel border border-line bg-panel divide-y divide-line">
            {/* QRIS Instan */}
            <div className={cn(draf.metodePembayaran === "qris" ? "bg-linen/50" : "bg-white")}>
              <label className="flex cursor-pointer flex-wrap items-center justify-between gap-3 p-4">
                <span className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="metodePembayaran"
                    checked={draf.metodePembayaran === "qris"}
                    onChange={() => ubah({ metodePembayaran: "qris" })}
                    className="size-4 accent-olive-deep"
                  />
                  <span className="text-sm font-semibold text-ink">QRIS Instan</span>
                </span>
                <span className="flex flex-wrap gap-1.5">
                  {["GoPay", "OVO", "DANA", "M-Banking"].map((b) => (
                    <Lencana key={b} nada="linen">
                      {b}
                    </Lencana>
                  ))}
                </span>
              </label>

              {draf.metodePembayaran === "qris" && (
                <div className="animasi-masuk border-t border-line bg-white/80 p-4 sm:p-5">
                  <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                    <div className="grid size-24 shrink-0 place-items-center rounded-kartu border border-line bg-white p-2 text-ink">
                      <QrCode aria-hidden className="size-16 text-olive-deep" strokeWidth={1.5} />
                    </div>
                    <div className="text-xs leading-relaxed text-muted">
                      <p className="mb-1.5 text-sm font-semibold text-ink">
                        Scan QRIS untuk membayar secara instan
                      </p>
                      <ol className="list-inside list-decimal space-y-0.5">
                        <li>Buka aplikasi e-wallet atau m-banking pilihan Anda.</li>
                        <li>Scan kode QR di samping atau simpan gambar QRIS.</li>
                        <li>
                          Konfirmasi nominal{" "}
                          {nominalBayar > 0 ? formatRupiah(nominalBayar) : "sesuai tagihan"}, lalu
                          klik Bayar Sekarang.
                        </li>
                      </ol>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Transfer Bank / Virtual Account */}
            <div className={cn(draf.metodePembayaran === "transfer" ? "bg-linen/50" : "bg-white")}>
              <label className="flex cursor-pointer flex-wrap items-center justify-between gap-3 p-4">
                <span className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="metodePembayaran"
                    checked={draf.metodePembayaran === "transfer"}
                    onChange={() => ubah({ metodePembayaran: "transfer" })}
                    className="size-4 accent-olive-deep"
                  />
                  <span className="text-sm font-semibold text-ink">
                    Transfer Bank / Virtual Account
                  </span>
                </span>
                <span className="flex flex-wrap gap-1.5">
                  {["BCA", "Mandiri", "BRI", "BNI"].map((b) => (
                    <Lencana key={b} nada="linen">
                      {b}
                    </Lencana>
                  ))}
                </span>
              </label>

              {draf.metodePembayaran === "transfer" && (
                <div className="animasi-masuk border-t border-line bg-white/80 p-4 text-xs leading-relaxed text-muted">
                  {rekening ? (
                    <p>
                      Transfer ke rekening <strong className="text-ink">{rekening.bank}</strong>{" "}
                      <strong className="text-ink">{rekening.nomor}</strong> a.n.{" "}
                      <strong className="text-ink">{rekening.atasNama}</strong>, lalu unggah bukti
                      transfer pada halaman pesanan Anda.
                    </p>
                  ) : (
                    <p>
                      Nomor rekening tujuan dan unggah bukti transfer tersedia di halaman detail
                      pesanan setelah pesanan disimpan.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Bayar di Butik */}
            <div className={cn(draf.metodePembayaran === "butik" ? "bg-linen/50" : "bg-white")}>
              <label className="flex cursor-pointer flex-wrap items-center justify-between gap-3 p-4">
                <span className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="metodePembayaran"
                    checked={draf.metodePembayaran === "butik"}
                    onChange={() => ubah({ metodePembayaran: "butik" })}
                    className="size-4 accent-olive-deep"
                  />
                  <span className="text-sm font-semibold text-ink">
                    Bayar di Butik Koes Busana (Saat Pengukuran / Pengambilan)
                  </span>
                </span>
              </label>

              {draf.metodePembayaran === "butik" && (
                <div className="animasi-masuk border-t border-line bg-white/80 p-4 text-xs leading-relaxed text-muted">
                  Dibayar langsung di butik: <strong className="text-ink">{toko.alamatLengkap}</strong>{" "}
                  ({toko.jam}).
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Galat & Tombol Aksi */}
        <div>
          {masuk ? (
            <Tombol onClick={() => setKonfirmasi(true)} className="min-h-12 w-full text-base">
              {draf.metodePembayaran === "butik" || nominalBayar === 0
                ? "Konfirmasi Pesanan"
                : `Konfirmasi & Bayar — ${formatRupiah(nominalBayar)}`}
            </Tombol>
          ) : (
            <div className="grid gap-3 rounded-panel border border-line bg-panel p-4">
              <p className="text-sm text-ink">
                Masuk dulu agar pesanan dan pembayaran tersimpan di akun Anda. Isian di formulir ini
                tidak akan hilang.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <TombolTautan href="/masuk?lanjut=/pesanan" className="w-full">
                  Masuk untuk melanjutkan
                </TombolTautan>
                <TombolTautan href="/daftar?lanjut=/pesanan" varian="garis" className="w-full">
                  Buat akun
                </TombolTautan>
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-sm">
            <button
              type="button"
              onClick={onUbah}
              disabled={memuat}
              className="inline-flex items-center gap-1.5 font-medium text-muted hover:text-ink"
            >
              <ArrowLeft aria-hidden className="size-4" />
              Kembali ke Data & Pengantaran
            </button>
            <button
              type="button"
              onClick={onBatal}
              disabled={memuat}
              className="font-medium text-clay-deep hover:underline"
            >
              Batalkan pesanan
            </button>
          </div>
        </div>
      </div>

      <KonfirmasiPesanan
        buka={konfirmasi}
        onTutup={() => setKonfirmasi(false)}
        draf={draf}
        baris={baris}
        metode={LABEL_METODE[draf.metodePembayaran]}
        nominal={nominalBayar}
        memuat={memuat}
        galat={galat}
        onSetuju={onSimpan}
      />

      {/* Ringkasan invoice di sebelah kanan */}
      <RingkasanPesan
        baris={baris}
        pakaiUkuranStandar={draf.caraUkur === "standar"}
        mode="invoice"
        pengambilan={draf.pengambilan}
        alamatTerisi
        skemaPembayaran={draf.skemaPembayaran}
      />
    </div>
  );
}

function BarisUbah({
  label,
  nilai,
  onUbah,
}: {
  label: string;
  nilai: string;
  onUbah: () => void;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-4 py-3 text-sm sm:px-5">
      <div className="grid min-w-0 flex-1 gap-1 sm:grid-cols-[6.5rem_1fr] sm:gap-4">
        <span className="text-muted">{label}</span>
        <span className="font-medium text-ink break-words">{nilai || "—"}</span>
      </div>
      <button
        type="button"
        onClick={onUbah}
        aria-label={`Ubah ${label.toLowerCase()}`}
        className="shrink-0 text-xs font-semibold text-ink underline underline-offset-4 hover:text-olive-deep"
      >
        Ubah
      </button>
    </div>
  );
}
