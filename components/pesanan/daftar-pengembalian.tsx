import { formatRupiah, formatTanggal } from "@/lib/format";
import { labelMetodeKembali, type Pengembalian } from "@/lib/pengembalian";

/** Catatan uang yang sudah dikembalikan. Dipakai halaman pelanggan, admin, dan invoice. */
export function DaftarPengembalian({ daftar }: { daftar: Pengembalian[] }) {
  return (
    <ul className="divide-y divide-line text-sm">
      {daftar.map((k) => (
        <li key={k._id} className="py-3 first:pt-0 last:pb-0">
          <p className="font-semibold">
            {formatRupiah(k.jumlah)} · {formatTanggal(k.tanggal)}
          </p>
          <p className="break-words text-muted">
            {labelMetodeKembali[k.metode]}
            {k.referensi && ` · ${k.referensi}`}
          </p>
          {k.adaBukti && (
            <a
              href={`/api/pengembalian/${k._id}/bukti`}
              target="_blank"
              rel="noopener noreferrer"
              className="tanpa-cetak inline-flex min-h-9 items-center underline"
            >
              Lihat bukti
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
