import { Baris } from "@/components/ui/kartu";
import { ANGGARAN } from "@/lib/desain";
import { formatTanggal } from "@/lib/format";
import type { DetailPesanan } from "@/lib/tipe";
import { GaleriLampiran } from "./lampiran-revisi";

/** Permintaan desain custom, tampil sama untuk pelanggan dan admin. */
export function DetailDesain({
  orderId,
  desain: d,
}: {
  orderId: string;
  desain: NonNullable<DetailPesanan["desain"]>;
}) {
  return (
    <div className="text-sm">
      <p className="whitespace-pre-line">{d.deskripsi}</p>
      <GaleriLampiran dasar={`/api/pesanan/${orderId}/referensi`} lampiran={d.referensi} />
      {(d.bahan || d.anggaran || d.dibutuhkan) && (
        <dl className="mt-4 border-t border-line pt-3">
          {d.bahan && <Baris label="Bahan">{d.bahan}</Baris>}
          {d.anggaran && <Baris label="Kisaran anggaran">{ANGGARAN[d.anggaran]} per potong</Baris>}
          {d.dibutuhkan && <Baris label="Dibutuhkan">{formatTanggal(d.dibutuhkan)}</Baris>}
        </dl>
      )}
    </div>
  );
}
