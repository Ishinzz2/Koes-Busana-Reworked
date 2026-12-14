"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pesan } from "@/components/ui/halaman";
import { Isian } from "@/components/ui/isian";
import { Tombol } from "@/components/ui/tombol";
import { TIPE_BUKTI, galatBerkas } from "@/lib/bukti";
import { formatRupiah } from "@/lib/format";
import { kirim, useAksi } from "@/lib/klien";
import type { JenisBayar } from "@/lib/tipe";

export type Rekening = { bank: string; nomor: string; atasNama: string; contoh: boolean };

export function FormTransfer({
  orderId,
  jenis,
  jumlah,
  rekening,
}: {
  orderId: string;
  jenis: JenisBayar;
  jumlah: number;
  rekening: Rekening;
}) {
  const router = useRouter();
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const [berkas, setBerkas] = useState<File | null>(null);
  const [pratinjau, setPratinjau] = useState<string | null>(null);
  const [catatan, setCatatan] = useState("");
  const [disalin, setDisalin] = useState<string | null>(null);

  useEffect(() => () => void (pratinjau && URL.revokeObjectURL(pratinjau)), [pratinjau]);

  function pilih(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    const salah = f && galatBerkas(f);
    setGalat(salah);
    setBerkas(salah ? null : f);
    setPratinjau(f && !salah ? URL.createObjectURL(f) : null);
    if (salah) e.target.value = "";
  }

  async function salin(teks: string, apa: string) {
    await navigator.clipboard.writeText(teks).then(
      () => setDisalin(`${apa} disalin`),
      () => setDisalin("Tidak bisa menyalin otomatis. Salin manual dari layar.")
    );
  }

  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!berkas) {
          setGalat("Pilih foto bukti transfer dulu.");
          return;
        }
        jalankan(async () => {
          const form = new FormData();
          form.set("orderId", orderId);
          form.set("jenis", jenis);
          form.set("bukti", berkas);
          if (catatan.trim()) form.set("catatan", catatan.trim());
          await kirim("/api/pembayaran/transfer", form);
          router.refresh();
        });
      }}
    >
      <div className="rounded-kartu bg-linen p-4 text-sm">
        {rekening.contoh && (
          <p className="mb-3 font-semibold text-clay-deep">
            Rekening contoh untuk mode lokal. Jangan mengirim uang ke nomor ini.
          </p>
        )}
        <dl className="grid gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <dt className="text-muted">
                {rekening.bank} a.n. {rekening.atasNama}
              </dt>
              <dd className="text-lg font-semibold tracking-wide">{rekening.nomor}</dd>
            </div>
            <Tombol
              varian="garis"
              className="px-3"
              onClick={() => salin(rekening.nomor, "Nomor rekening")}
            >
              Salin nomor
            </Tombol>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-beige-3 pt-2">
            <div>
              <dt className="text-muted">Jumlah tepat</dt>
              <dd className="text-lg font-semibold">{formatRupiah(jumlah)}</dd>
            </div>
            <Tombol
              varian="garis"
              className="px-3"
              onClick={() => salin(String(jumlah), "Jumlah")}
            >
              Salin jumlah
            </Tombol>
          </div>
        </dl>
        <p role="status" className="mt-1 text-olive-deep empty:hidden">
          {disalin}
        </p>
      </div>

      <div>
        <label htmlFor="bukti" className="mb-1.5 block text-sm font-semibold">
          Foto bukti transfer
        </label>
        <input
          id="bukti"
          type="file"
          accept={TIPE_BUKTI.join(",")}
          onChange={pilih}
          aria-describedby="bukti-ket"
          className="block w-full rounded-tombol border border-dashed border-line-strong bg-white p-3 text-sm file:mr-3 file:min-h-9 file:cursor-pointer file:rounded-tombol file:border-0 file:bg-linen file:px-3 file:font-semibold"
        />
        <p id="bukti-ket" className="mt-1.5 text-sm text-muted">
          PNG, JPG, atau WebP, maksimal 1,5 MB. Hanya kamu dan admin yang bisa melihatnya.
        </p>
        {pratinjau && (
          // Berkas lokal milik pengguna, tidak perlu dioptimalkan next/image.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={pratinjau}
            alt="Pratinjau bukti transfer"
            className="mt-3 max-h-64 rounded-kartu border border-line"
          />
        )}
      </div>
      <Isian
        label="Catatan (opsional)"
        maxLength={300}
        placeholder="Misalnya nama pemilik rekening pengirim"
        value={catatan}
        onChange={(e) => setCatatan(e.target.value)}
      />
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      <Tombol type="submit" memuat={memuat}>
        Kirim bukti transfer
      </Tombol>
    </form>
  );
}
