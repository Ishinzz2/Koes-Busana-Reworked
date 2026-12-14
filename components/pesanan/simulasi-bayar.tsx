"use client";

import { Pesan } from "@/components/ui/halaman";
import { Tombol } from "@/components/ui/tombol";
import { kirim, muatPenuh, useAksi } from "@/lib/klien";

const hasil = [
  ["valid", "Simulasikan berhasil", "utama"],
  ["ditolak", "Simulasikan ditolak", "garis"],
  ["kedaluwarsa", "Simulasikan kedaluwarsa", "garis"],
] as const;

export function SimulasiBayar({ paymentId }: { paymentId: string }) {
  const { memuat, galat, jalankan } = useAksi();
  return (
    <div className="grid gap-3">
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      {hasil.map(([nilai, label, varian]) => (
        <Tombol
          key={nilai}
          varian={varian}
          disabled={memuat}
          onClick={() =>
            jalankan(async () => {
              const { nomorPesanan } = await kirim<{ nomorPesanan: string }>(
                `/api/pembayaran/${paymentId}/simulasi`,
                { hasil: nilai }
              );
              await muatPenuh(`/pesanan-saya/${nomorPesanan}`);
            })
          }
        >
          {label}
        </Tombol>
      ))}
    </div>
  );
}
