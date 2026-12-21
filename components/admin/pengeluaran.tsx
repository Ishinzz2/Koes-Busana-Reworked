"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pesan } from "@/components/ui/halaman";
import { Isian } from "@/components/ui/isian";
import { Tombol } from "@/components/ui/tombol";
import { kirim, useAksi } from "@/lib/klien";

const KATEGORI = [
  "Sewa tempat",
  "Listrik dan air",
  "Upah penjahit",
  "Transportasi",
  "Perlengkapan",
  "Promosi",
];

export function FormPengeluaran({ hariIni }: { hariIni: string }) {
  const router = useRouter();
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const kosong = { tanggal: hariIni, kategori: "", jumlah: "", catatan: "" };
  const [isi, setIsi] = useState(kosong);
  const [info, setInfo] = useState<string | null>(null);
  const ubah = (bagian: Partial<typeof isi>) => setIsi((x) => ({ ...x, ...bagian }));

  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setInfo(null);
        const jumlah = Number(isi.jumlah.replace(/\D/g, ""));
        if (!jumlah) {
          setGalat("Isi jumlah pengeluaran.");
          return;
        }
        const beres = await jalankan(() =>
          kirim("/api/pengeluaran", { ...isi, jumlah, catatan: isi.catatan.trim() || null }),
        );
        if (!beres) return;
        setIsi(kosong);
        setInfo("Pengeluaran tercatat.");
        router.refresh();
      }}
    >
      <Isian
        label="Tanggal"
        type="date"
        required
        max={hariIni}
        value={isi.tanggal}
        onChange={(e) => ubah({ tanggal: e.target.value })}
      />
      <Isian
        label="Kategori"
        required
        maxLength={60}
        list="kategori-pengeluaran"
        placeholder="Misalnya Listrik dan air"
        value={isi.kategori}
        onChange={(e) => ubah({ kategori: e.target.value })}
      />
      <datalist id="kategori-pengeluaran">
        {KATEGORI.map((k) => (
          <option key={k} value={k} />
        ))}
      </datalist>
      <Isian
        label="Jumlah (Rp)"
        inputMode="numeric"
        required
        value={isi.jumlah}
        onChange={(e) => {
          const n = Number(e.target.value.replace(/\D/g, ""));
          ubah({ jumlah: n ? n.toLocaleString("id-ID") : "" });
        }}
      />
      <Isian
        label="Catatan (opsional)"
        maxLength={300}
        value={isi.catatan}
        onChange={(e) => ubah({ catatan: e.target.value })}
      />
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      {info && <Pesan nada="sukses">{info}</Pesan>}
      <Tombol type="submit" memuat={memuat}>
        Catat pengeluaran
      </Tombol>
    </form>
  );
}

export function HapusPengeluaran({ id, label }: { id: string; label: string }) {
  const router = useRouter();
  const { memuat, galat, jalankan } = useAksi();
  return (
    <>
      <button
        type="button"
        disabled={memuat}
        aria-label={`Hapus ${label}`}
        className="-my-2 inline-flex min-h-9 items-center text-clay-deep underline disabled:opacity-50"
        onClick={() =>
          jalankan(async () => {
            if (!window.confirm(`Hapus ${label}? Tindakan ini tidak bisa dibatalkan.`)) return;
            await kirim(`/api/pengeluaran/${id}`, undefined, "DELETE");
            router.refresh();
          })
        }
      >
        Hapus
      </button>
      {galat && (
        <span role="alert" className="block text-xs text-clay-deep">
          {galat}
        </span>
      )}
    </>
  );
}
