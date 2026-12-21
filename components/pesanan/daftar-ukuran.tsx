import { Baris } from "@/components/ui/kartu";
import { formatTanggal } from "@/lib/format";
import type { DetailPesanan, ItemPesanan } from "@/lib/tipe";
import { labelCaraUkur } from "@/lib/ukuran";

const sidik = (i: ItemPesanan) =>
  i.measurements.map((u) => `${u.namaUkuran}:${u.nilai}${u.satuan}`).sort().join("|");

/** Ukuran sebuah pesanan: cara ukur, jadwal, lalu angkanya. Item berukuran sama digabung. */
export function DaftarUkuran({ pesanan: p }: { pesanan: DetailPesanan }) {
  const kelompok = new Map<string, ItemPesanan[]>();
  for (const i of p.items) {
    if (i.measurements.length === 0) continue;
    const kunci = p.caraUkur === "standar" ? i._id : sidik(i);
    kelompok.set(kunci, [...(kelompok.get(kunci) ?? []), i]);
  }

  return (
    <div className="grid gap-4 text-sm">
      {p.caraUkur && (
        <p>
          <span className="font-semibold">{labelCaraUkur[p.caraUkur]}</span>
          {p.jadwalUkur && (
            <span className="block text-muted">
              Jadwal datang {formatTanggal(p.jadwalUkur.tanggal)}, pukul {p.jadwalUkur.jam} WIB
            </span>
          )}
        </p>
      )}
      {kelompok.size === 0 && (
        <p className="text-muted">
          {p.caraUkur === "ditempat" ? "Belum diukur. Angka muncul di sini setelah pengukuran." : "Tidak ada angka ukuran."}
        </p>
      )}
      {[...kelompok].map(([kunci, items]) => (
        <div key={kunci}>
          {(kelompok.size > 1 || p.caraUkur === "standar") && (
            <p className="font-semibold">
              {items.map((i) => [i.namaProdukSnapshot, i.ukuran && `ukuran ${i.ukuran}`].filter(Boolean).join(", ")).join("; ")}
            </p>
          )}
          <dl className="grid gap-x-10 sm:grid-cols-2">
            {items[0].measurements.map((u) => (
              <Baris key={u._id} label={u.namaUkuran}>
                {u.nilai.toLocaleString("id-ID")} {u.satuan}
              </Baris>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
