import { CircleAlert } from "lucide-react";
import { TombolTautan } from "@/components/ui/tombol";
import { labelStatus } from "@/lib/admin-labels";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { statusTerminal } from "@/lib/order-status";
import type { DetailPesanan } from "@/lib/tipe";

/**
 * Penanda bahwa pembayaran yang masuk baru uang muka. Tidak tampil sebelum DP
 * diterima, setelah lunas, atau bila pesanan sudah ditutup.
 */
export function BannerDp({
  pesanan: p,
  ringkas = false,
  tautanBayar,
  className,
}: {
  pesanan: Pick<DetailPesanan, "status" | "invoice" | "payments">;
  /** Versi pendek untuk daftar pesanan. */
  ringkas?: boolean;
  tautanBayar?: string;
  className?: string;
}) {
  const { invoice } = p;
  if (!invoice || invoice.statusBayar !== "dp_terbayar" || statusTerminal(p.status)) return null;
  const persen = Math.round((invoice.jumlahDibayar / invoice.totalTagihan) * 100);
  const diproses = p.payments.some((b) => b.statusVerifikasi === "pending");

  return (
    <section
      aria-label="Status uang muka"
      className={cn(
        "rounded-panel border-2 border-clay bg-sand text-ink",
        ringkas ? "p-4" : "p-5 md:p-6",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <CircleAlert aria-hidden className={cn("mt-0.5 shrink-0 text-clay-deep", ringkas ? "size-5" : "size-6")} />
        <div className="min-w-0 flex-1">
          <p className={cn("text-clay-deep", ringkas ? "font-semibold" : "font-serif text-xl leading-7 font-semibold")}>
            Baru DP (uang muka), belum lunas
          </p>
          {!ringkas && (
            <p className="mt-1 text-sm">
              {diproses
                ? "Pelunasanmu sedang diproses. Statusnya berubah setelah pembayaran diterima."
                : "Lunasi sisanya sebelum pesanan diambil atau dikirim."}
            </p>
          )}
          <div aria-hidden className="mt-3 h-2 overflow-hidden rounded-full bg-white">
            <div className="h-full bg-clay" style={{ width: `${persen}%` }} />
          </div>
          <dl className={cn("mt-3 grid gap-x-6 gap-y-2 text-sm", ringkas ? "grid-cols-2" : "sm:grid-cols-3")}>
            <Angka label={`Sudah dibayar (${persen}%)`}>{formatRupiah(invoice.jumlahDibayar)}</Angka>
            <Angka label="Sisa tagihan">
              <span className="text-clay-deep">{formatRupiah(invoice.sisaTagihan)}</span>
            </Angka>
            {!ringkas && <Angka label="Status pesanan">{labelStatus[p.status] ?? p.status}</Angka>}
          </dl>
          {tautanBayar && !diproses && (
            <TombolTautan href={tautanBayar} className="tanpa-cetak mt-4">
              Lunasi {formatRupiah(invoice.sisaTagihan)}
            </TombolTautan>
          )}
        </div>
      </div>
    </section>
  );
}

function Angka({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="text-base font-semibold">{children}</dd>
    </div>
  );
}
