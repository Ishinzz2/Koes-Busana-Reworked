import Link from "next/link";
import { LencanaBayar, LencanaStatus } from "@/components/ui/lencana";
import type { BarisPesanan } from "@/lib/admin-data";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { formatNomorWa } from "@/lib/site";
import { Sel, Tabel } from "./tabel";

export function TabelPesanan({ pesanan }: { pesanan: BarisPesanan[] }) {
  return (
    <Tabel kepala={["Nomor", "Pelanggan", "Target", "Total", "Pembayaran", "Status"]}>
      {pesanan.map((p) => (
        <tr key={p._id}>
          <Sel>
            <Link
              href={`/admin/pesanan/${p.nomorPesanan}`}
              className="-my-2 inline-flex min-h-9 items-center font-semibold whitespace-nowrap underline"
            >
              {p.nomorPesanan}
            </Link>
          </Sel>
          <Sel>
            {p.namaPemesan}
            <span className="block text-muted">{formatNomorWa(p.noWhatsapp)}</span>
          </Sel>
          <Sel>{formatTanggal(p.deadline) || "-"}</Sel>
          <Sel className="font-semibold">{formatRupiah(p.total)}</Sel>
          <Sel>
            <LencanaBayar status={p.statusPembayaran} />
          </Sel>
          <Sel>
            <LencanaStatus status={p.status} />
          </Sel>
        </tr>
      ))}
    </Tabel>
  );
}
