"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Check, CheckCircle2, Clock, Copy, Loader2, QrCode } from "lucide-react";
import QRCode from "qrcode";
import { Lencana } from "@/components/ui/lencana";
import { Tombol, TombolTautan } from "@/components/ui/tombol";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { kirim } from "@/lib/klien";
import { rekening, toko } from "@/lib/site";
import { BATAS_BAYAR_MENIT } from "@/lib/batas-bayar";
import type { Draf } from "./draf";
import { useSisaDetik } from "./hitung-mundur";
import { TombolSimulasi, type HasilSimulasi } from "./tombol-simulasi";
import { modeLokal } from "@/sanity/lib/konfigurasi";

type BankKode = "BCA" | "Mandiri" | "BRI" | "BNI";

const BANK_VA: Record<BankKode, { nama: string; kodeVa: string }> = {
  BCA: { nama: "BCA Virtual Account", kodeVa: "3901 0812 3456 7890" },
  Mandiri: { nama: "Mandiri Virtual Account", kodeVa: "8950 8081 2345 6789" },
  BRI: { nama: "BRI Virtual Account", kodeVa: "8881 0081 2345 6789" },
  BNI: { nama: "BNI Virtual Account", kodeVa: "8808 0812 3456 7890" },
};

export const LABEL_METODE: Record<Draf["metodePembayaran"], string> = {
  qris: "QRIS Instan",
  transfer: "Transfer Bank / Virtual Account",
  butik: "Bayar di Butik Koes Busana",
};

export function InstruksiBayar({
  nomorPesanan,
  nominalBayar,
  skemaPembayaran,
  metode,
  paymentId = null,
  onGantiMetode,
}: {
  nomorPesanan: string;
  nominalBayar: number;
  skemaPembayaran: Draf["skemaPembayaran"];
  metode: Draf["metodePembayaran"];
  paymentId?: string | null;
  onGantiMetode: () => void;
}) {
  const [bank, setBank] = useState<BankKode>("BCA");
  const [qrUrl, setQrUrl] = useState<string>("");
  const [selesai, setSelesai] = useState(false);
  const [simulasi, setSimulasi] = useState<HasilSimulasi | null>(null);
  // Hanya pembayaran virtual yang dibatasi waktu; bayar di butik boleh kapan saja.
  const berbatas = metode !== "butik";
  const [salinTeks, setSalinTeks] = useState<string | null>(null);
  // Batas waktu sama dengan pembayaran online di server: 45 menit.
  const [tenggat] = useState(() => new Date(Date.now() + BATAS_BAYAR_MENIT * 60_000));
  const sisaDetik = useSisaDetik(selesai || !berbatas ? null : tenggat) ?? BATAS_BAYAR_MENIT * 60;
  const kedaluwarsa = simulasi === "kedaluwarsa" || (berbatas && !selesai && sisaDetik === 0);

  function pilihSimulasi(hasil: HasilSimulasi) {
    setSimulasi(hasil);
    setSelesai(hasil === "valid");
    window.scrollTo({ top: 0 });
  }

  useEffect(() => {
    if (metode !== "qris" || selesai) return;
    const payload = `KOES-BUSANA|${nomorPesanan}|${nominalBayar}`;
    QRCode.toDataURL(payload, {
      width: 220,
      margin: 1,
      color: { dark: "#282b26", light: "#ffffff" },
    })
      .then(setQrUrl)
      .catch(() => setQrUrl(""));
  }, [metode, nomorPesanan, nominalBayar, selesai]);

  // Cek status pembayaran otomatis ke server (untuk QRIS bila paymentId tersedia).
  useEffect(() => {
    if (selesai || kedaluwarsa || !paymentId || metode !== "qris") return;

    let aktif = true;
    const cek = async () => {
      try {
        const { status } = await kirim<{ status: string }>(`/api/pembayaran/${paymentId}/periksa`);
        if (aktif && status === "valid") {
          setSelesai(true);
        }
      } catch {
        // Abaikan error sementara saat polling.
      }
    };

    const interval = setInterval(cek, 4000);
    return () => {
      aktif = false;
      clearInterval(interval);
    };
  }, [metode, paymentId, selesai, kedaluwarsa]);

  const jam = String(Math.floor(sisaDetik / 3600)).padStart(2, "0");
  const menit = String(Math.floor((sisaDetik % 3600) / 60)).padStart(2, "0");
  const detik = String(sisaDetik % 60).padStart(2, "0");

  function salin(nilai: string, kunci: string) {
    navigator.clipboard?.writeText(nilai).catch(() => {});
    setSalinTeks(kunci);
    setTimeout(() => setSalinTeks(null), 2000);
  }

  const catatanSimulasi = simulasi && (
    <p className="mt-3 text-sm font-semibold text-clay-deep">
      Ini simulasi. Status pesanan sebenarnya tidak berubah.
    </p>
  );

  if (selesai) {
    return (
      <div className="mx-auto max-w-2xl py-4">
        <div role="status" className="rounded-panel border border-olive-deep/30 bg-sage p-6 md:p-8">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-olive-deep text-paper">
              <CheckCircle2 aria-hidden className="size-6" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-olive-deep">
                Notifikasi Pembayaran
              </p>
              <h1 className="judul-2 mt-1 text-ink">Pembayaran Selesai!</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Terima kasih! Pembayaran Anda untuk pesanan{" "}
                <strong className="text-ink">{nomorPesanan}</strong> telah terverifikasi secara
                otomatis.
              </p>
              {catatanSimulasi}
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-panel border border-line bg-panel p-6">
          <h2 className="mb-4 border-b border-line pb-3 font-serif text-xl font-semibold text-ink">
            Rincian Transaksi
          </h2>
          <dl className="grid gap-3 text-sm">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-muted">Nomor Pesanan</dt>
              <dd className="font-semibold text-ink">{nomorPesanan}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-muted">Metode Pembayaran</dt>
              <dd className="font-semibold text-ink">
                {metode === "transfer" ? `${LABEL_METODE[metode]} (${bank})` : LABEL_METODE[metode]}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-muted">Skema Pembayaran</dt>
              <dd className="font-semibold text-ink">
                {skemaPembayaran === "dp" ? "DP (50%)" : "Lunas (100%)"}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-muted">Status</dt>
              <dd>
                <Lencana nada="sage">
                  {skemaPembayaran === "dp" ? "DP Terbayar" : "Pembayaran Lunas"}
                </Lencana>
              </dd>
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-line pt-3">
              <dt className="font-semibold text-ink">Total Dibayar</dt>
              <dd className="font-serif text-2xl font-semibold text-ink">
                {nominalBayar > 0 ? formatRupiah(nominalBayar) : "Menunggu konfirmasi"}
              </dd>
            </div>
          </dl>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <TombolTautan href={`/pesanan-saya/${nomorPesanan}`} className="w-full">
              Pantau Pesanan Saya
            </TombolTautan>
            <TombolTautan href="/katalog" varian="garis" className="w-full">
              Kembali ke Katalog
            </TombolTautan>
          </div>
          <div className="mt-3 text-center">
            <TombolTautan href="/" varian="polos" className="text-xs text-muted">
              Kembali ke Beranda
            </TombolTautan>
          </div>
        </div>
      </div>
    );
  }

  if (simulasi === "ditolak") {
    return (
      <div className="mx-auto max-w-2xl py-4">
        <div role="alert" className="rounded-panel border border-clay/40 bg-clay-soft p-6 md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-clay-deep">
            Pembayaran gagal
          </p>
          <h1 className="judul-2 mt-1 text-ink">Pembayaran tidak berhasil</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Pembayaran pesanan <strong className="text-ink">{nomorPesanan}</strong> ditolak
            penyedia. Pesananmu tetap tersimpan, dan kamu bisa mencoba lagi atau memakai cara bayar
            lain.
          </p>
          {catatanSimulasi}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Tombol onClick={() => setSimulasi(null)} className="w-full">
              Coba bayar lagi
            </Tombol>
            <Tombol varian="garis" onClick={onGantiMetode} className="w-full">
              Pilih cara bayar lain
            </Tombol>
          </div>
        </div>
      </div>
    );
  }

  if (kedaluwarsa) {
    return (
      <div className="mx-auto max-w-2xl py-4">
        <div role="alert" className="rounded-panel border border-clay/40 bg-clay-soft p-6 md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-clay-deep">
            Pembayaran kedaluwarsa
          </p>
          <h1 className="judul-2 mt-1 text-ink">Waktu pembayaran habis</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Batas {BATAS_BAYAR_MENIT} menit untuk pesanan{" "}
            <strong className="text-ink">{nomorPesanan}</strong> sudah lewat. Pesananmu tetap
            tersimpan; buka halaman pesanan untuk membayar ulang.
          </p>
          {catatanSimulasi}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <TombolTautan href={`/pesanan-saya/${nomorPesanan}`} className="w-full">
              Buka pesanan
            </TombolTautan>
            <Tombol varian="garis" onClick={onGantiMetode} className="w-full">
              Pilih cara bayar lain
            </Tombol>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl py-2">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
            Nomor Pesanan: {nomorPesanan}
          </p>
          <h1 className="judul-2 mt-1 text-ink">
            {berbatas ? "Selesaikan Pembayaran" : "Pesanan tercatat"}
          </h1>
          <p className="mt-1 text-xs text-muted">{LABEL_METODE[metode]}</p>
        </div>
        {berbatas && (
          <div className="flex items-center gap-2 rounded-kartu border border-line bg-linen px-3.5 py-2 text-xs font-semibold text-ink">
            <Clock aria-hidden className="size-4 text-olive-deep" />
            <span>
              Batas waktu: {jam}:{menit}:{detik}
            </span>
          </div>
        )}
      </div>

      {/* Kartu Instruksi Pembayaran */}
      <div className="rounded-panel border border-line bg-panel p-5 md:p-7">
        {/* Nominal Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-kartu border border-line bg-linen/70 p-4">
          <div>
            <p className="text-xs text-muted">
              Total yang harus dibayar ({skemaPembayaran === "dp" ? "DP 50%" : "Lunas 100%"})
            </p>
            <p className="mt-0.5 font-serif text-2xl font-semibold text-ink">
              {nominalBayar > 0 ? formatRupiah(nominalBayar) : "Sesuai invoice"}
            </p>
          </div>
          {nominalBayar > 0 && (
            <Tombol
              varian="garis"
              onClick={() => salin(String(nominalBayar), "nominal")}
              className="min-h-9 bg-white px-3 text-xs"
            >
              {salinTeks === "nominal" ? (
                <>
                  <Check aria-hidden className="size-3.5 text-olive-deep" /> Tersalin
                </>
              ) : (
                <>
                  <Copy aria-hidden className="size-3.5" /> Salin Nominal
                </>
              )}
            </Tombol>
          )}
        </div>

        {/* Konten sesuai metode */}
        {metode === "qris" && (
          <div className="flex flex-col items-center text-center">
            <p className="text-sm font-semibold text-ink">Koes Busana — QRIS</p>
            <p className="mt-0.5 text-xs text-muted">
              NMID: ID10203040506 · Mendukung GoPay, OVO, DANA, ShopeePay & M-Banking
            </p>
            <div className="my-5 rounded-panel border border-line bg-white p-4 shadow-xs">
              {qrUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrUrl} alt="Kode QRIS Pembayaran Koes Busana" className="size-48" />
              ) : (
                <div className="grid size-48 place-items-center text-muted">
                  <QrCode className="size-24 text-olive-deep" />
                </div>
              )}
            </div>
            <ol className="mb-6 max-w-md space-y-1.5 text-left text-xs leading-relaxed text-muted">
              <li>1. Buka aplikasi e-wallet atau mobile banking di ponsel Anda.</li>
              <li>2. Pilih menu Scan / Bayar QRIS lalu arahkan ke kode QR di atas.</li>
              <li>
                3. Pastikan nama merchant adalah <strong>Koes Busana</strong> dan nominal sesuai.
              </li>
              <li>
                4. Setelah Anda menyelesaikan pembayaran, halaman ini akan <strong>otomatis</strong>{" "}
                beralih ke konfirmasi pembayaran selesai.
              </li>
            </ol>

            <div className="flex w-full items-center justify-center gap-2 rounded-kartu border border-line bg-sage/60 px-4 py-3 text-xs font-medium text-olive-deep">
              <Loader2 aria-hidden className="size-4 animate-spin" />
              <span>Menunggu pembayaran — terverifikasi otomatis setelah QRIS dibayar</span>
            </div>
          </div>
        )}

        {metode === "transfer" && (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
              Pilih Bank Tujuan
            </p>
            <div className="mb-5 grid grid-cols-4 gap-2">
              {(["BCA", "Mandiri", "BRI", "BNI"] as BankKode[]).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBank(b)}
                  className={cn(
                    "rounded-tombol border py-2 text-xs font-semibold transition-colors",
                    bank === b
                      ? "border-olive-deep bg-sage text-olive-deep"
                      : "border-line bg-white text-ink hover:border-line-strong",
                  )}
                >
                  {b}
                </button>
              ))}
            </div>

            <div className="rounded-kartu border border-line bg-white p-4">
              <p className="text-xs text-muted">{BANK_VA[bank].nama}</p>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono text-lg font-semibold tracking-wide text-ink">
                  {rekening && bank === rekening.bank ? rekening.nomor : BANK_VA[bank].kodeVa}
                </p>
                <Tombol
                  varian="garis"
                  onClick={() =>
                    salin(
                      rekening && bank === rekening.bank
                        ? rekening.nomor
                        : BANK_VA[bank].kodeVa.replace(/\s+/g, ""),
                      "va",
                    )
                  }
                  className="min-h-9 px-3 text-xs"
                >
                  {salinTeks === "va" ? (
                    <>
                      <Check aria-hidden className="size-3.5 text-olive-deep" /> Tersalin
                    </>
                  ) : (
                    <>
                      <Copy aria-hidden className="size-3.5" /> Salin Nomor
                    </>
                  )}
                </Tombol>
              </div>
              <p className="mt-2 text-xs text-muted">
                Atas nama:{" "}
                <strong className="text-ink">{rekening?.atasNama ?? "Koes Busana"}</strong>
              </p>
            </div>

            <ol className="my-5 space-y-1.5 text-xs leading-relaxed text-muted">
              <li>1. Masuk ke aplikasi mobile banking atau ATM {bank} Anda.</li>
              <li>2. Pilih menu Transfer / Virtual Account dan masukkan nomor di atas.</li>
              <li>3. Konfirmasi nominal pembayaran dan selesaikan transaksi.</li>
              <li>
                4. Status pembayaran akan diverifikasi secara otomatis oleh sistem atau admin pada
                halaman pesanan Anda.
              </li>
            </ol>

            <TombolTautan href={`/pesanan-saya/${nomorPesanan}`} className="w-full">
              Pantau Status Pembayaran di Pesanan Saya
            </TombolTautan>
          </div>
        )}

        {metode === "butik" && (
          <div className="space-y-4">
            <div className="rounded-kartu border border-line bg-white p-4 text-sm">
              <p className="font-semibold text-ink">Pembayaran Langsung di Butik</p>
              <p className="mt-1 text-xs text-muted">{toko.alamatLengkap}</p>
              <p className="mt-0.5 text-xs text-muted">Jam layanan: {toko.jam}</p>
            </div>
            <p className="text-xs leading-relaxed text-muted">
              Pesanan Anda sudah tercatat. Tunjukkan nomor pesanan <strong>{nomorPesanan}</strong>{" "}
              saat datang ke butik untuk melakukan pengukuran atau pembayaran di lokasi. Tidak ada
              batas waktu pembayaran, tetapi kain baru dipotong setelah DP diterima.
            </p>
            <TombolTautan href={`/pesanan-saya/${nomorPesanan}`} className="w-full">
              Lihat Detail Pesanan Saya
            </TombolTautan>
          </div>
        )}

        {modeLokal && berbatas && (
          <div className="mt-6">
            <TombolSimulasi
              keterangan="Untuk mencoba tampilan tiap hasil. Status pesanan sebenarnya tidak berubah."
              onPilih={pilihSimulasi}
            />
          </div>
        )}

        <div className="mt-6 border-t border-line pt-4">
          <Tombol varian="garis" onClick={onGantiMetode} className="w-full">
            <ArrowLeft aria-hidden className="size-4" />
            Ganti Metode Pembayaran
          </Tombol>
        </div>
      </div>
    </div>
  );
}
