import { cn } from "@/lib/cn";
import { labelRevisi, labelStatus, labelStatusBayar, labelVerifikasi } from "@/lib/admin-labels";

const nada = {
  linen: "bg-linen text-muted",
  krem: "bg-beige-2 text-ink",
  sage: "bg-sage text-olive-deep",
  abu: "bg-beige-4 text-ink",
  tua: "bg-olive-deep text-paper",
  pasir: "bg-sand text-clay-deep",
  bata: "bg-clay-soft text-clay-deep",
};
type Nada = keyof typeof nada;

const nadaStatus: Record<string, Nada> = {
  baru: "linen",
  dipotong: "krem",
  dijahit: "sage",
  finishing: "abu",
  siap: "tua",
  selesai: "sage",
  dibatalkan: "bata",
};
const nadaBayar: Record<string, Nada> = {
  menunggu_harga: "linen",
  belum_bayar: "pasir",
  kurang_dp: "pasir",
  dp_terbayar: "bata",
  lunas: "sage",
  lebih: "pasir",
};
const nadaVerifikasi: Record<string, Nada> = {
  pending: "pasir",
  valid: "sage",
  ditolak: "bata",
  kedaluwarsa: "linen",
};
const nadaRevisi: Record<string, Nada> = {
  diajukan: "pasir",
  disetujui: "sage",
  ditolak: "bata",
  selesai: "linen",
};

export function Lencana({ nada: n = "linen", children }: { nada?: Nada; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-badge px-2 py-1 text-xs leading-4 font-semibold tracking-[0.06em] whitespace-nowrap uppercase",
        nada[n]
      )}
    >
      {children}
    </span>
  );
}

export const LencanaStatus = ({ status }: { status: string }) => (
  <Lencana nada={nadaStatus[status]}>{labelStatus[status] ?? status}</Lencana>
);
export const LencanaBayar = ({ status }: { status: string }) => (
  <Lencana nada={nadaBayar[status]}>{labelStatusBayar[status] ?? status}</Lencana>
);
export const LencanaVerifikasi = ({ status }: { status: string }) => (
  <Lencana nada={nadaVerifikasi[status]}>{labelVerifikasi[status] ?? status}</Lencana>
);
export const LencanaRevisi = ({ status }: { status: string }) => (
  <Lencana nada={nadaRevisi[status]}>{labelRevisi[status] ?? status}</Lencana>
);
