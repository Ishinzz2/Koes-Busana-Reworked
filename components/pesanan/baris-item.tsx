import { formatRupiah } from "@/lib/format";
import type { ItemPesanan } from "@/lib/tipe";
import { FotoKecil } from "./ringkasan";

export function DaftarItem({
  items,
  foto,
  harga = true,
}: {
  items: ItemPesanan[];
  foto: Record<string, string>;
  harga?: boolean;
}) {
  return (
    <ul className="grid gap-4">
      {items.map((i) => (
        <li key={i._id} className="flex items-center gap-3 text-sm">
          <FotoKecil src={i.slugSnapshot ? foto[i.slugSnapshot] : null} />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{i.namaProdukSnapshot}</p>
            <p className="text-muted">
              {[i.kategoriSnapshot, i.warna, i.ukuran && `Ukuran ${i.ukuran}`, `${i.jumlah} potong`]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          {harga && (
            <p className="text-right font-semibold">
              {i.hargaSatuan > 0 ? formatRupiah(i.hargaSatuan * i.jumlah) : "Konsultasi"}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
