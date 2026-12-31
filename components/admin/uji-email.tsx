"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pesan } from "@/components/ui/halaman";
import { Tombol } from "@/components/ui/tombol";
import { kirim, useAksi } from "@/lib/klien";

export function UjiEmail() {
  const router = useRouter();
  const { memuat, galat, jalankan } = useAksi();
  const [tujuan, setTujuan] = useState<string | null>(null);
  return (
    <div className="mt-4 grid gap-4">
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      {tujuan && <Pesan nada="sukses">Email uji dikirim ke {tujuan}. Periksa juga folder spam.</Pesan>}
      <div>
        <Tombol
          varian="garis"
          memuat={memuat}
          onClick={() => {
            setTujuan(null);
            jalankan(async () => {
              const { tujuan } = await kirim<{ tujuan: string }>("/api/pengaturan/uji-email");
              setTujuan(tujuan);
              router.refresh();
            });
          }}
        >
          Kirim email uji
        </Tombol>
      </div>
    </div>
  );
}
