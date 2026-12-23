"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pesan } from "@/components/ui/halaman";
import { Area, Isian } from "@/components/ui/isian";
import { Tombol } from "@/components/ui/tombol";
import { tanggalWib } from "@/lib/format";
import { kirim, useAksi } from "@/lib/klien";

/** Untuk pesanan yang harganya sudah terkunci: hanya target selesai dan catatan. */
export function FormTarget({
  orderId,
  awal,
}: {
  orderId: string;
  awal: { deadline: string; kesepakatan: string };
}) {
  const router = useRouter();
  const { memuat, galat, jalankan } = useAksi();
  const [isi, setIsi] = useState(awal);
  const [info, setInfo] = useState(false);
  return (
    <form
      className="grid gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setInfo(false);
        if (!(await jalankan(() => kirim(`/api/pesanan/${orderId}/target`, isi, "PUT")))) return;
        setInfo(true);
        router.refresh();
      }}
    >
      <Isian
        label="Target selesai"
        type="date"
        required
        // Target lama yang sudah lewat tetap boleh tampil sampai diganti.
        min={tanggalWib()}
        className="sm:max-w-60"
        value={isi.deadline}
        onChange={(e) => setIsi({ ...isi, deadline: e.target.value })}
      />
      <Area
        label="Catatan dan kesepakatan"
        bantuan="Terlihat oleh pelanggan."
        maxLength={2000}
        value={isi.kesepakatan}
        onChange={(e) => setIsi({ ...isi, kesepakatan: e.target.value })}
      />
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      {info && <Pesan nada="sukses">Target tersimpan.</Pesan>}
      <div>
        <Tombol type="submit" memuat={memuat}>
          Simpan target
        </Tombol>
      </div>
    </form>
  );
}
