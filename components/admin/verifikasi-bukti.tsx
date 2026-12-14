"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Pesan } from "@/components/ui/halaman";
import { Area } from "@/components/ui/isian";
import { Tombol } from "@/components/ui/tombol";
import { kirim, useAksi } from "@/lib/klien";

export function VerifikasiBukti({ paymentId, nomor }: { paymentId: string; nomor: string }) {
  const router = useRouter();
  const { memuat, galat, jalankan } = useAksi();
  const [tolak, setTolak] = useState(false);
  const [alasan, setAlasan] = useState("");

  const putuskan = (status: "valid" | "ditolak") =>
    jalankan(async () => {
      await kirim(`/api/pembayaran/${paymentId}/verifikasi`, { status, alasan });
      setTolak(false);
      router.refresh();
    });

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Tombol
          memuat={memuat && !tolak}
          onClick={() => putuskan("valid")}
          aria-label={`Terima pembayaran ${nomor}`}
        >
          Terima
        </Tombol>
        <Tombol
          varian="garis"
          disabled={memuat}
          onClick={() => setTolak(true)}
          aria-label={`Tolak pembayaran ${nomor}`}
        >
          Tolak
        </Tombol>
      </div>
      {galat && !tolak && (
        <Pesan nada="galat" className="mt-3">
          {galat}
        </Pesan>
      )}
      <Dialog buka={tolak} onTutup={() => setTolak(false)} judul="Tolak bukti pembayaran">
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            putuskan("ditolak");
          }}
        >
          <Area
            label="Alasan"
            bantuan={`Dibaca pelanggan pesanan ${nomor}.`}
            placeholder="Misalnya nominal di bukti berbeda dari tagihan"
            required
            minLength={5}
            maxLength={300}
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
          />
          {galat && <Pesan nada="galat">{galat}</Pesan>}
          <Tombol type="submit" varian="bahaya" memuat={memuat}>
            Tolak bukti
          </Tombol>
        </form>
      </Dialog>
    </div>
  );
}
