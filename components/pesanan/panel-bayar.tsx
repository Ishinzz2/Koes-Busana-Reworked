"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pesan } from "@/components/ui/halaman";
import { PilihanKartu } from "@/components/ui/pilihan-kartu";
import { Tombol, TombolLuar } from "@/components/ui/tombol";
import { labelJenisBayar, labelMetode } from "@/lib/admin-labels";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { kirim, muatPenuh, useAksi } from "@/lib/klien";
import { toko } from "@/lib/site";
import { pilihanBayar } from "@/lib/tagihan";
import type { JenisBayar, Pembayaran, RencanaBayar, Tagihan } from "@/lib/tipe";
import { BATAS_BAYAR_MENIT, tenggatBayar } from "@/lib/batas-bayar";
import { FormTransfer, type Rekening } from "./form-transfer";
import { TombolSimulasi } from "./tombol-simulasi";
import { LencanaHitungMundur, useSisaDetik } from "./hitung-mundur";

type Metode = "qris" | "gopay" | "transfer" | "butik";

const teksJenis: Record<JenisBayar, string> = {
  dp: "Produksi dimulai setelah DP diterima",
  penuh: "Lunas sekali bayar",
  pelunasan: "Sisa tagihan setelah DP",
};

export function PanelBayar({
  orderId,
  tagihan,
  payments,
  rekening,
  online,
  simulasi,
  rencana,
}: {
  orderId: string;
  tagihan: Tagihan;
  payments: Pembayaran[];
  rekening: Rekening | null;
  online: boolean;
  simulasi: boolean;
  /** Pilihan saat memesan, dipakai sebagai nilai awal. */
  rencana?: RencanaBayar | null;
}) {
  const menunggu = payments.find((p) => p.statusVerifikasi === "pending");
  const terakhir = payments.at(-1);
  if (menunggu) return <PembayaranMenunggu p={menunggu} simulasi={simulasi} />;

  return (
    <>
      {terakhir?.statusVerifikasi === "ditolak" && (
        <Pesan nada="galat" judul="Pembayaran terakhir belum bisa diterima" className="mb-5">
          {terakhir.alasanTolak ?? "Silakan kirim ulang."}
        </Pesan>
      )}
      {terakhir?.statusVerifikasi === "kedaluwarsa" && (
        <Pesan className="mb-5">
          Pembayaran {labelMetode[terakhir.metode]} sebelumnya tidak diselesaikan dalam batas {BATAS_BAYAR_MENIT} menit.
          Kamu bisa mencoba lagi.
        </Pesan>
      )}
      <PilihCara orderId={orderId} tagihan={tagihan} rekening={rekening} online={online} rencana={rencana} />
    </>
  );
}

function PilihCara({
  orderId,
  tagihan,
  rekening,
  online,
  rencana,
}: {
  orderId: string;
  tagihan: Tagihan;
  rekening: Rekening | null;
  online: boolean;
  rencana?: RencanaBayar | null;
}) {
  const { memuat, galat, jalankan } = useAksi();
  const opsi = pilihanBayar(tagihan);
  const [jenisPilih, setJenis] = useState<JenisBayar | null>(rencana?.skema ?? null);
  const terpilih = opsi.find((o) => o.jenis === jenisPilih) ?? opsi[0];
  const [metode, setMetode] = useState<Metode | null>(
    rencana && (rencana.metode !== "qris" || online) && (rencana.metode !== "transfer" || rekening)
      ? rencana.metode
      : null
  );
  if (!terpilih) return null;

  const daftarMetode: { nilai: Metode; judul: string; teks: string }[] = [
    ...(online
      ? [
          {
            nilai: "qris" as const,
            judul: "QRIS",
            teks: "Pindai dengan aplikasi bank atau dompet digital apa pun. Terverifikasi otomatis.",
          },
          {
            nilai: "gopay" as const,
            judul: "GoPay",
            teks: "Bayar dari aplikasi Gojek atau GoPay. Terverifikasi otomatis.",
          },
        ]
      : []),
    ...(rekening
      ? [
          {
            nilai: "transfer" as const,
            judul: "Transfer bank",
            teks: "Transfer manual, lalu unggah foto bukti. Diperiksa admin pada jam layanan.",
          },
        ]
      : []),
    {
      nilai: "butik",
      judul: "Bayar di butik",
      teks: "Tunai di tempat pada jam layanan, tanpa batas waktu.",
    },
  ];

  const bayar = () =>
    jalankan(async () => {
      const { url } = await kirim<{ url: string }>("/api/pembayaran/online", {
        orderId,
        jenis: terpilih.jenis,
        metode,
      });
      await muatPenuh(url);
    });

  return (
    <div className="grid gap-6">
      {opsi.length > 1 && (
        <div>
          <p aria-hidden className="mb-2 text-sm font-semibold">Jumlah yang dibayar</p>
          <PilihanKartu
            label="Jumlah yang dibayar"
            nilai={terpilih.jenis}
            onUbah={setJenis}
            pilihan={opsi.map((o) => ({
              nilai: o.jenis,
              judul: `${labelJenisBayar[o.jenis]} · ${formatRupiah(o.jumlah)}`,
              teks: teksJenis[o.jenis],
            }))}
          />
        </div>
      )}
      <div>
        <p aria-hidden className="mb-2 text-sm font-semibold">Cara membayar</p>
        <PilihanKartu label="Cara membayar" nilai={metode} onUbah={setMetode} pilihan={daftarMetode} />
      </div>
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      {metode === "butik" ? (
        <Pesan judul={`Siapkan ${formatRupiah(terpilih.jumlah)}`}>
          Datang ke {toko.alamatLengkap}, {toko.jam}, dan tunjukkan nomor pesanan ini. Admin mencatat pembayaranmu di
          tempat. Kain dipotong setelah DP diterima.
        </Pesan>
      ) : metode === "transfer" && rekening ? (
        <FormTransfer
          orderId={orderId}
          jenis={terpilih.jenis}
          jumlah={terpilih.jumlah}
          rekening={rekening}
        />
      ) : (
        <Tombol onClick={bayar} memuat={memuat} disabled={!metode}>
          {metode
            ? `Bayar ${formatRupiah(terpilih.jumlah)} dengan ${labelMetode[metode]}`
            : "Pilih cara membayar"}
        </Tombol>
      )}
    </div>
  );
}

function PembayaranMenunggu({ p, simulasi }: { p: Pembayaran; simulasi: boolean }) {
  const router = useRouter();
  const { memuat, galat, jalankan } = useAksi();
  const [info, setInfo] = useState<string | null>(null);
  const transfer = p.metode === "transfer";
  const sisa = useSisaDetik(transfer ? null : tenggatBayar(p.dibayarAt));
  const habis = !transfer && sisa === 0;

  useEffect(() => {
    if (transfer) return;
    // Pelanggan yang baru kembali dari Midtrans langsung melihat status terbaru
    // tanpa menunggu webhook.
    let batal = false;
    kirim<{ status: string }>(`/api/pembayaran/${p._id}/periksa`)
      .then(({ status }) => !batal && status !== "pending" && router.refresh())
      .catch(() => {});
    return () => {
      batal = true;
    };
  }, [p._id, transfer, router]);

  // Begitu waktu habis, server diminta menutup pembayaran ini lalu halaman dimuat ulang.
  useEffect(() => {
    if (!habis) return;
    const t = setTimeout(() => {
      kirim(`/api/pembayaran/${p._id}/periksa`)
        .catch(() => {})
        .finally(() => router.refresh());
    }, 61_000);
    return () => clearTimeout(t);
  }, [habis, p._id, router]);

  const periksa = () =>
    jalankan(async () => {
      setInfo(null);
      const { status } = await kirim<{ status: string }>(`/api/pembayaran/${p._id}/periksa`);
      if (status === "pending") setInfo("Pembayaran belum kami terima. Coba periksa lagi sebentar lagi.");
      else router.refresh();
    });

  const batalkan = () =>
    jalankan(async () => {
      const tanya = transfer
        ? "Batalkan bukti transfer ini? Kamu perlu mengunggah ulang setelahnya."
        : "Batalkan pembayaran ini dan pilih cara lain? Jangan batalkan bila uang sudah terpotong.";
      if (!window.confirm(tanya)) return;
      await kirim(`/api/pembayaran/${p._id}/batal`);
      router.refresh();
    });

  return (
    <div className="grid gap-4">
      <Pesan judul={transfer ? "Bukti transfer sedang diperiksa" : `Menunggu pembayaran ${labelMetode[p.metode]}`}>
        {labelJenisBayar[p.jenis]} {formatRupiah(p.jumlah)}, {formatTanggal(p.dibayarAt)}.{" "}
        {transfer
          ? "Admin memeriksa bukti pada jam layanan. Kami kabari hasilnya lewat email."
          : habis
            ? "Waktu pembayaran sudah habis. Halaman ini diperbarui sebentar lagi, lalu kamu bisa membayar ulang."
            : "Selesaikan pembayaran sebelum waktu habis. Status berubah otomatis setelah pembayaran berhasil."}
      </Pesan>
      {!transfer && <LencanaHitungMundur sisa={sisa} className="justify-self-start" />}
      {info && <Pesan>{info}</Pesan>}
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      <div className="flex flex-wrap gap-3">
        {transfer ? (
          p.adaBukti && (
            <TombolLuar href={`/api/pembayaran/${p._id}/bukti`} varian="garis">
              Lihat bukti
            </TombolLuar>
          )
        ) : (
          <>
            {p.midtransUrl && !habis && (
              <Tombol onClick={() => muatPenuh(p.midtransUrl!)} disabled={memuat}>
                Lanjutkan pembayaran
              </Tombol>
            )}
            <Tombol varian="garis" onClick={periksa} memuat={memuat}>
              Periksa status
            </Tombol>
          </>
        )}
        <Tombol varian="polos" onClick={batalkan} disabled={memuat}>
          {transfer ? "Batalkan" : "Ganti cara bayar"}
        </Tombol>
      </div>
      {simulasi && !transfer && (
        <TombolSimulasi
          keterangan="Mengubah status pembayaran ini di data lokal. Tidak ada uang yang berpindah."
          disabled={memuat}
          onPilih={(hasil) =>
            jalankan(async () => {
              await kirim(`/api/pembayaran/${p._id}/simulasi`, { hasil });
              router.refresh();
            })
          }
        />
      )}
    </div>
  );
}
