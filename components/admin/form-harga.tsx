"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pesan } from "@/components/ui/halaman";
import { Area, Isian } from "@/components/ui/isian";
import { Baris } from "@/components/ui/kartu";
import { Tombol } from "@/components/ui/tombol";
import { formatRupiah, tanggalWib } from "@/lib/format";
import { kirim, useAksi } from "@/lib/klien";
import { usePengaturan } from "@/components/situs/pengaturan";
import { jumlahDPDari } from "@/lib/tagihan";

const angka = (teks: string) => Number(teks.replace(/\D/g, "")) || 0;
const ribuan = (teks: string) => (angka(teks) > 0 ? angka(teks).toLocaleString("id-ID") : "");

export function FormHarga({
  orderId,
  awal,
  sudahAda,
}: {
  orderId: string;
  awal: { totalHarga: number; deadline: string; kesepakatan: string };
  sudahAda: boolean;
}) {
  const router = useRouter();
  const { dpPersen } = usePengaturan();
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const [buka, setBuka] = useState(!sudahAda);
  const [harga, setHarga] = useState(ribuan(String(awal.totalHarga)));
  const [deadline, setDeadline] = useState(awal.deadline);
  const [kesepakatan, setKesepakatan] = useState(awal.kesepakatan);
  const total = angka(harga);

  if (!buka) {
    return (
      <Tombol varian="garis" onClick={() => setBuka(true)}>
        Ubah harga atau target
      </Tombol>
    );
  }

  return (
    <form
      className="grid gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (angka(harga) < 1000) {
          setGalat("Isi harga busana.");
          return;
        }
        const beres = await jalankan(() =>
          kirim(`/api/pesanan/${orderId}/harga`, {
            totalHarga: angka(harga),
            deadline,
            kesepakatan,
          })
        );
        if (beres) {
          setBuka(false);
          router.refresh();
        }
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Isian
          label="Harga busana (Rp)"
          inputMode="numeric"
          required
          value={harga}
          onChange={(e) => setHarga(ribuan(e.target.value))}
        />
        <Isian
          label="Target selesai"
          type="date"
          required
          min={tanggalWib()}
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
        />
        <Area
          className="sm:col-span-2"
          label="Catatan dan kesepakatan"
          bantuan="Terlihat oleh pelanggan."
          maxLength={2000}
          value={kesepakatan}
          onChange={(e) => setKesepakatan(e.target.value)}
        />
      </div>
      <dl className="border-t border-line pt-3">
        <Baris label="Total tagihan" besar>
          {formatRupiah(total)}
        </Baris>
        <Baris label={`DP ${dpPersen}%`}>{formatRupiah(jumlahDPDari(total, dpPersen))}</Baris>
      </dl>
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      <div className="flex gap-2">
        <Tombol type="submit" memuat={memuat}>
          {sudahAda ? "Simpan perubahan" : "Tetapkan harga"}
        </Tombol>
        {sudahAda && (
          <Tombol varian="polos" onClick={() => setBuka(false)}>
            Batal
          </Tombol>
        )}
      </div>
    </form>
  );
}
