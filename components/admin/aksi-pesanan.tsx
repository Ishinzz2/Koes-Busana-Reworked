"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PilihanPolos } from "@/components/ui/isian";
import { Tombol } from "@/components/ui/tombol";
import { labelJenisBayar, labelRevisi } from "@/lib/admin-labels";
import { formatRupiah } from "@/lib/format";
import { kirim, useAksi } from "@/lib/klien";
import type { JenisBayar } from "@/lib/tipe";

const Galat = ({ pesan }: { pesan: string | null }) =>
  pesan && (
    <p role="alert" className="mt-2 text-sm text-clay-deep">
      {pesan}
    </p>
  );

export function CatatTunai({
  orderId,
  opsi,
}: {
  orderId: string;
  opsi: { jenis: JenisBayar; jumlah: number }[];
}) {
  const router = useRouter();
  const { memuat, galat, jalankan } = useAksi();
  return (
    <div className="grid gap-2">
      {opsi.map(({ jenis, jumlah }) => (
        <Tombol
          key={jenis}
          varian="garis"
          disabled={memuat}
          onClick={() =>
            jalankan(async () => {
              if (!window.confirm(`Uang tunai ${formatRupiah(jumlah)} sudah diterima?`)) return;
              await kirim("/api/pembayaran/tunai", { orderId, jenis });
              router.refresh();
            })
          }
        >
          Tunai {labelJenisBayar[jenis]} · {formatRupiah(jumlah)}
        </Tombol>
      ))}
      <Galat pesan={galat} />
    </div>
  );
}

export function StatusRevisi({ revisionId, status }: { revisionId: string; status: string }) {
  const router = useRouter();
  const { memuat, galat, jalankan } = useAksi();
  const [pilih, setPilih] = useState(status);
  return (
    <div>
      <div className="flex gap-2">
        <div className="w-40">
          <PilihanPolos
            aria-label="Status revisi"
            value={pilih}
            onChange={(e) => setPilih(e.target.value)}
          >
            {Object.entries(labelRevisi).map(([nilai, label]) => (
              <option key={nilai} value={nilai}>
                {label}
              </option>
            ))}
          </PilihanPolos>
        </div>
        <Tombol
          memuat={memuat}
          disabled={pilih === status}
          onClick={() =>
            jalankan(async () => {
              await kirim(`/api/revisi/${revisionId}`, { status: pilih }, "PATCH");
              router.refresh();
            })
          }
        >
          Simpan
        </Tombol>
      </div>
      <Galat pesan={galat} />
    </div>
  );
}
