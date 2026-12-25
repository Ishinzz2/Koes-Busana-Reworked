"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Pesan } from "@/components/ui/halaman";
import { Isian, Pilihan } from "@/components/ui/isian";
import { Tombol } from "@/components/ui/tombol";
import { TIPE_BUKTI, galatBerkas } from "@/lib/bukti";
import { formatRupiah, tanggalWib } from "@/lib/format";
import { kirim, useAksi } from "@/lib/klien";
import { METODE_KEMBALI, labelMetodeKembali, type MetodeKembali } from "@/lib/pengembalian";

/** Mencatat pengembalian yang sudah dilakukan admin di luar sistem. */
export function FormPengembalian({
  orderId,
  sisa,
  bolehFoto,
}: {
  orderId: string;
  sisa: number;
  bolehFoto: boolean;
}) {
  const router = useRouter();
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const [buka, setBuka] = useState(false);
  const [jumlah, setJumlah] = useState(sisa.toLocaleString("id-ID"));
  const [tanggal, setTanggal] = useState(() => tanggalWib());
  const [metode, setMetode] = useState<MetodeKembali>("transfer");
  const [referensi, setReferensi] = useState("");
  const [foto, setFoto] = useState<File | null>(null);

  function simpan(e: React.FormEvent) {
    e.preventDefault();
    const nominal = Number(jumlah.replace(/\D/g, ""));
    if (!nominal || nominal > sisa) {
      setGalat(`Isi jumlah antara Rp1 dan ${formatRupiah(sisa)}.`);
      return;
    }
    if (metode !== "tunai" && !referensi.trim() && !foto) {
      setGalat(bolehFoto ? "Isi nomor referensi atau lampirkan foto bukti." : "Isi nomor referensi.");
      return;
    }
    jalankan(async () => {
      const form = new FormData();
      form.set("jumlah", String(nominal));
      form.set("sisaDilihat", String(sisa));
      form.set("tanggal", tanggal);
      form.set("metode", metode);
      form.set("referensi", referensi.trim());
      if (foto) form.set("bukti", foto);
      await kirim(`/api/pesanan/${orderId}/pengembalian`, form);
      setBuka(false);
      router.refresh();
    });
  }

  return (
    <>
      <Tombol onClick={() => setBuka(true)}>Catat pengembalian</Tombol>
      <Dialog buka={buka} onTutup={() => setBuka(false)} judul="Catat pengembalian dana">
        <form className="grid gap-5" onSubmit={simpan}>
          <p className="text-sm text-muted">
            Kembalikan uangnya dulu, lalu catat di sini. Sistem ini tidak memindahkan uang.
          </p>
          <Isian
            label="Jumlah (Rp)"
            inputMode="numeric"
            required
            bantuan={`Harus dikembalikan ${formatRupiah(sisa)}. Boleh bertahap.`}
            value={jumlah}
            onChange={(e) => {
              const n = Number(e.target.value.replace(/\D/g, ""));
              setJumlah(n ? n.toLocaleString("id-ID") : "");
            }}
          />
          <Isian
            label="Tanggal dikembalikan"
            type="date"
            required
            max={tanggalWib()}
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
          />
          <Pilihan label="Cara" value={metode} onChange={(e) => setMetode(e.target.value as MetodeKembali)}>
            {METODE_KEMBALI.map((m) => (
              <option key={m} value={m}>
                {labelMetodeKembali[m]}
              </option>
            ))}
          </Pilihan>
          <Isian
            label={metode === "tunai" ? "Keterangan (opsional)" : "Nomor referensi"}
            maxLength={120}
            bantuan="Terlihat oleh pelanggan."
            value={referensi}
            onChange={(e) => setReferensi(e.target.value)}
          />
          {bolehFoto && (
            <Isian
              label="Foto bukti (opsional)"
              type="file"
              accept={TIPE_BUKTI.join(",")}
              bantuan="PNG, JPG, atau WebP, maksimal 1,5 MB."
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                const salah = f && galatBerkas(f);
                setGalat(salah);
                setFoto(salah ? null : f);
                if (salah) e.target.value = "";
              }}
            />
          )}
          {galat && <Pesan nada="galat">{galat}</Pesan>}
          <Tombol type="submit" memuat={memuat}>
            Simpan catatan
          </Tombol>
        </form>
      </Dialog>
    </>
  );
}
