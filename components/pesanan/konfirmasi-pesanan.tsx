"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Pesan } from "@/components/ui/halaman";
import { Baris } from "@/components/ui/kartu";
import { Tombol } from "@/components/ui/tombol";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { usePengaturan } from "@/components/situs/pengaturan";
import { labelCaraUkur, titikWajib } from "@/lib/ukuran";
import type { Draf } from "./draf";
import type { BarisPesan } from "./pemesanan";
import { barisTampil, keUkuran } from "./baris-ukuran";

/** Pemeriksaan terakhir sebelum pesanan benar-benar dikirim. */
export function KonfirmasiPesanan({
  buka,
  onTutup,
  draf,
  baris,
  penerima,
  alamat,
  metode,
  nominal,
  memuat,
  galat,
  onSetuju,
}: {
  buka: boolean;
  onTutup: () => void;
  draf: Draf;
  baris: BarisPesan[];
  penerima: string;
  /** Null bila diambil di butik. */
  alamat: string | null;
  /** Null bila harganya masih harus ditetapkan admin. */
  metode: string | null;
  nominal: number;
  memuat: boolean;
  galat: string | null;
  onSetuju: () => void;
}) {
  return (
    <Dialog buka={buka} onTutup={onTutup} judul="Konfirmasi pesanan">
      <Isi {...{ onTutup, draf, baris, penerima, alamat, metode, nominal, memuat, galat, onSetuju }} />
    </Dialog>
  );
}

function Isi({
  onTutup,
  draf,
  baris,
  penerima,
  alamat,
  metode,
  nominal,
  memuat,
  galat,
  onSetuju,
}: Omit<Parameters<typeof KonfirmasiPesanan>[0], "buka">) {
  const { toko, dpPersen } = usePengaturan();
  // Dipasang ulang tiap dialog dibuka, jadi persetujuan selalu diminta lagi.
  const [setuju, setSetuju] = useState(false);
  const ukuran = keUkuran(
    barisTampil(draf.ukuranBadan, titikWajib(baris.map((b) => b.produk.kelompok)))
  );

  return (
    <div className="grid gap-4 text-sm">
      <p className="text-muted">Periksa sekali lagi. Setelah dikirim, perubahan dilakukan lewat pengajuan revisi.</p>
      <ul className="divide-y divide-line border-y border-line">
        {baris.map((b) => (
          <li key={b.kunci} className="flex justify-between gap-4 py-2.5">
            <span>
              <span className="font-semibold">{b.produk.nama}</span>
              <span className="block text-muted">
                {[b.warna, draf.caraUkur === "standar" && b.ukuran && `Ukuran ${b.ukuran}`, `${b.jumlah} potong`]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
            <span className="font-semibold">
              {b.produk.harga ? formatRupiah(b.produk.harga * b.jumlah) : "Konsultasi"}
            </span>
          </li>
        ))}
      </ul>
      <dl>
        <Baris label="Penerima">{penerima}</Baris>
        <Baris label="Ukuran">
          {labelCaraUkur[draf.caraUkur]}
          {draf.caraUkur === "badan" && `, ${ukuran.length} titik terisi`}
          {draf.caraUkur === "ditempat" &&
            `, ${formatTanggal(draf.jadwalUkur.tanggal)} pukul ${draf.jadwalUkur.jam}`}
        </Baris>
        <Baris label={alamat ? "Dikirim ke" : "Diambil di"}>{alamat ?? toko.alamatLengkap}</Baris>
        {metode ? (
          <>
            <Baris label="Cara bayar">{metode}</Baris>
            <Baris label={draf.skemaPembayaran === "dp" ? `DP ${dpPersen}%` : "Total bayar"} besar>
              {formatRupiah(nominal)}
            </Baris>
          </>
        ) : (
          <Baris label="Pembayaran">Setelah harga ditetapkan admin</Baris>
        )}
      </dl>
      {alamat && <p className="text-muted">Belum termasuk ongkos kirim.</p>}

      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={setuju}
          onChange={(e) => setSetuju(e.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-olive-deep"
        />
        <span>Model, ukuran, alamat, dan cara bayar di atas sudah benar.</span>
      </label>
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      <div className="grid gap-2 sm:grid-cols-2">
        <Tombol varian="garis" onClick={onTutup} disabled={memuat}>
          Periksa lagi
        </Tombol>
        <Tombol onClick={onSetuju} memuat={memuat} disabled={!setuju}>
          Kirim pesanan
        </Tombol>
      </div>
    </div>
  );
}
