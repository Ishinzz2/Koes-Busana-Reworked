"use client";

import { Tombol } from "@/components/ui/tombol";

export type HasilSimulasi = "valid" | "kedaluwarsa" | "ditolak";

const PILIHAN: [HasilSimulasi, string][] = [
  ["valid", "Pembayaran berhasil"],
  ["kedaluwarsa", "Pembayaran kedaluwarsa"],
  ["ditolak", "Pembayaran gagal"],
];

/**
 * SEMENTARA: tombol untuk mencoba hasil pembayaran tanpa uang sungguhan.
 * Hanya dipasang di mode lokal; hapus komponen ini setelah Midtrans aktif.
 */
export function TombolSimulasi({
  keterangan,
  disabled,
  onPilih,
}: {
  keterangan: string;
  disabled?: boolean;
  onPilih: (hasil: HasilSimulasi) => void;
}) {
  return (
    <section
      aria-label="Simulasi pembayaran"
      className="rounded-kartu border border-dashed border-line-strong p-4 text-sm"
    >
      <p className="font-semibold">Simulasi pembayaran (sementara)</p>
      <p className="mt-1 mb-3 text-muted">{keterangan}</p>
      <div className="flex flex-wrap gap-2">
        {PILIHAN.map(([hasil, label]) => (
          <Tombol key={hasil} varian="garis" disabled={disabled} onClick={() => onPilih(hasil)}>
            {label}
          </Tombol>
        ))}
      </div>
    </section>
  );
}
