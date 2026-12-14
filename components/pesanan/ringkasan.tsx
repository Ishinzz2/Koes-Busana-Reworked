import Image from "next/image";
import type { ReactNode } from "react";
import { Baris, JudulKartu, Kartu } from "@/components/ui/kartu";
import { formatRupiah } from "@/lib/format";
import { jumlahDPDari } from "@/lib/tagihan";
import type { BarisPesan } from "./pemesanan";

export function FotoKecil({ src }: { src?: string | null }) {
  return (
    <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-badge bg-beige-3">
      {src && <Image src={src} alt="" fill sizes="48px" className="object-cover" />}
    </div>
  );
}

export const totalPerkiraan = (baris: BarisPesan[]) =>
  baris.reduce((n, b) => n + (b.produk.harga ?? 0) * b.jumlah, 0);

export function RingkasanPesan({
  baris,
  children,
  daftar = true,
}: {
  baris: BarisPesan[];
  children: ReactNode;
  daftar?: boolean;
}) {
  const total = totalPerkiraan(baris);
  const adaKonsultasi = baris.some((b) => b.produk.harga === null);
  const pengerjaan = [...new Set(baris.map((b) => b.produk.pengerjaan).filter(Boolean))];

  return (
    <Kartu className="lg:sticky lg:top-24">
      <JudulKartu>Ringkasan</JudulKartu>
      {baris.length === 0 ? (
        <p className="pb-4 text-sm text-muted">Belum ada produk yang dipilih.</p>
      ) : (
        <>
          {daftar && (
            <ul className="mb-3 grid gap-3 border-b border-line pb-4">
              {baris.map((b) => (
                <li key={b.kunci} className="flex gap-3">
                  <FotoKecil src={b.produk.foto} />
                  <div className="text-sm">
                    <p className="font-semibold">{b.produk.nama}</p>
                    <p className="text-muted">
                      {[b.ukuran && `Ukuran ${b.ukuran}`, `${b.jumlah} potong`]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <dl>
            {pengerjaan.length === 1 && <Baris label="Pengerjaan">{pengerjaan[0]}</Baris>}
            <Baris label="Perkiraan total" besar>
              {total > 0 ? formatRupiah(total) : "Harga konsultasi"}
            </Baris>
            {total > 0 && <Baris label="Perkiraan DP 50%">{formatRupiah(jumlahDPDari(total))}</Baris>}
          </dl>
          <p className="mt-2 mb-4 text-sm text-muted">
            {adaKonsultasi && "Belum termasuk model berharga konsultasi. "}
            Harga final dan ongkos kirim kami tetapkan setelah pesanan masuk. Belum ada yang perlu
            dibayar sekarang.
          </p>
        </>
      )}
      {children}
    </Kartu>
  );
}
