"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { X } from "lucide-react";
import { Pesan } from "@/components/ui/halaman";
import { PilihanPolos, kelasIsian } from "@/components/ui/isian";
import { JudulKartu, Kartu } from "@/components/ui/kartu";
import { Tombol } from "@/components/ui/tombol";
import type { Bahan } from "@/lib/admin-data";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { kirim, useAksi } from "@/lib/klien";
import type { BahanProduk } from "@/lib/produk-admin";

const keTeks = (n: number) => String(n).replace(".", ",");
const keAngka = (teks: string) => Number(teks.trim().replace(",", "."));

/** Bahan per potong diisi di sini, bukan di Studio, karena menentukan pemotongan stok. */
export function FormResep({ id, awal, bahan }: { id: string; awal: BahanProduk[]; bahan: Bahan[] }) {
  const router = useRouter();
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const [resep, setResep] = useState<Resep>(() =>
    awal.map((k) => ({ materialId: k.materialId, jumlah: keTeks(k.jumlah) }))
  );
  const [info, setInfo] = useState<string | null>(null);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setInfo(null);
    const kebutuhan = resep.map((r) => ({ materialId: r.materialId, jumlah: keAngka(r.jumlah) }));
    if (kebutuhan.some((k) => !(k.jumlah > 0))) {
      setGalat("Isi kebutuhan tiap bahan dengan angka lebih dari 0.");
      return;
    }
    if (!(await jalankan(() => kirim(`/api/produk/${id}/bahan`, { kebutuhan }, "PUT")))) return;
    setInfo("Bahan tersimpan.");
    router.refresh();
  }

  return (
    <form onSubmit={simpan} className="grid gap-5">
      <EditorResep resep={resep} onUbah={setResep} bahan={bahan} />
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      {info && <Pesan nada="sukses">{info}</Pesan>}
      <div>
        <Tombol type="submit" memuat={memuat}>
          Simpan bahan
        </Tombol>
      </div>
    </form>
  );
}

type Resep = { materialId: string; jumlah: string }[];

function EditorResep({
  resep,
  onUbah,
  bahan,
}: {
  resep: Resep;
  onUbah: (r: Resep) => void;
  bahan: Bahan[];
}) {
  const sisa = bahan.filter((b) => !resep.some((r) => r.materialId === b._id));
  const biaya = resep.reduce((n, r) => {
    const b = bahan.find((x) => x._id === r.materialId);
    return n + (b?.hargaPerSatuan ?? 0) * (keAngka(r.jumlah) || 0);
  }, 0);

  return (
    <Kartu>
      <JudulKartu>Bahan yang dipakai per potong</JudulKartu>
      <p className="mb-4 text-sm text-muted">
        Stok bahan ini berkurang otomatis saat kain dipotong, dan harganya dihitung sebagai biaya bahan di laporan.
      </p>
      {resep.length === 0 && <p className="mb-4 text-sm">Belum ada bahan.</p>}
      <ul className="grid gap-3">
        {resep.map((r, i) => {
          const b = bahan.find((x) => x._id === r.materialId);
          const ganti = (bagian: Partial<Resep[number]>) =>
            onUbah(resep.map((x, j) => (j === i ? { ...x, ...bagian } : x)));
          return (
            <li key={r.materialId} className="flex flex-wrap items-center gap-2">
              <div className="min-w-56 flex-1">
                <PilihanPolos
                  aria-label={`Bahan ${i + 1}`}
                  value={r.materialId}
                  onChange={(e) => ganti({ materialId: e.target.value })}
                >
                  {[...(b ? [b] : []), ...sisa].map((x) => (
                    <option key={x._id} value={x._id}>
                      {x.nama} · {x.warna}
                    </option>
                  ))}
                </PilihanPolos>
              </div>
              <input
                aria-label={`Kebutuhan ${b?.nama ?? "bahan"} per potong`}
                inputMode="decimal"
                value={r.jumlah}
                onChange={(e) => ganti({ jumlah: e.target.value })}
                className={cn(kelasIsian, "w-28")}
              />
              <span className="w-16 text-sm text-muted">{b?.satuan}</span>
              <button
                type="button"
                aria-label={`Hapus ${b?.nama ?? "bahan"}`}
                onClick={() => onUbah(resep.filter((_, j) => j !== i))}
                className="grid size-11 place-items-center rounded-tombol border border-line-strong hover:border-ink"
              >
                <X aria-hidden className="size-4" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {sisa.length > 0 ? (
          <Tombol
            varian="garis"
            onClick={() => onUbah([...resep, { materialId: sisa[0]._id, jumlah: "" }])}
          >
            Tambah bahan
          </Tombol>
        ) : (
          <p className="text-sm text-muted">Semua bahan sudah dipakai. Bahan baru ditambah di Stok bahan.</p>
        )}
        {resep.length > 0 && (
          <p className="text-sm">
            Perkiraan biaya bahan <span className="font-semibold">{formatRupiah(Math.round(biaya))}</span> per potong
          </p>
        )}
      </div>
    </Kartu>
  );
}
