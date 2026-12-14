"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pesan } from "@/components/ui/halaman";
import { Isian, Pilihan } from "@/components/ui/isian";
import { Tombol } from "@/components/ui/tombol";
import type { Bahan } from "@/lib/admin-data";
import { kirim, useAksi } from "@/lib/klien";

const bantuanJenis: Record<string, string> = {
  masuk: "Ditambahkan ke stok.",
  pemakaian: "Dikurangi dari stok. Pemakaian untuk pesanan tercatat otomatis saat kain dipotong.",
  koreksi: "Isi jumlah hasil hitung fisik. Stok disamakan dengan angka ini.",
};

export function FormMutasi({ bahan }: { bahan: Bahan[] }) {
  const router = useRouter();
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const [material, setMaterial] = useState(bahan[0]?._id ?? "");
  const [jenis, setJenis] = useState("masuk");
  const [jumlah, setJumlah] = useState("");
  const [catatan, setCatatan] = useState("");
  const [info, setInfo] = useState<string | null>(null);
  const terpilih = bahan.find((b) => b._id === material);

  return (
    <form
      className="grid gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setInfo(null);
        const nilai = Number(jumlah.replace(",", "."));
        if (!jumlah.trim() || !Number.isFinite(nilai)) {
          setGalat("Jumlah harus berupa angka.");
          return;
        }
        await jalankan(async () => {
          const { stokSaatIni } = await kirim<{ stokSaatIni: number }>("/api/inventaris", {
            material,
            jenis,
            jumlah: nilai,
            catatan,
          });
          setInfo(
            `Tersimpan. Stok ${terpilih?.nama} sekarang ${stokSaatIni.toLocaleString("id-ID")} ${terpilih?.satuan}.`
          );
          setJumlah("");
          setCatatan("");
          router.refresh();
        });
      }}
    >
      <Pilihan label="Bahan" value={material} onChange={(e) => setMaterial(e.target.value)}>
        {bahan.map((b) => (
          <option key={b._id} value={b._id}>
            {b.nama} · {b.warna}
          </option>
        ))}
      </Pilihan>
      <Pilihan
        label="Jenis mutasi"
        bantuan={bantuanJenis[jenis]}
        value={jenis}
        onChange={(e) => setJenis(e.target.value)}
      >
        <option value="masuk">Stok masuk</option>
        <option value="pemakaian">Pemakaian</option>
        <option value="koreksi">Koreksi</option>
      </Pilihan>
      <Isian
        label={`Jumlah${terpilih ? ` (${terpilih.satuan})` : ""}`}
        inputMode="decimal"
        required
        value={jumlah}
        onChange={(e) => setJumlah(e.target.value)}
      />
      <Isian
        label="Catatan (opsional)"
        placeholder="Misalnya belanja di pasar"
        maxLength={300}
        value={catatan}
        onChange={(e) => setCatatan(e.target.value)}
      />
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      {info && <Pesan nada="sukses">{info}</Pesan>}
      <Tombol type="submit" memuat={memuat}>
        Simpan mutasi
      </Tombol>
    </form>
  );
}
