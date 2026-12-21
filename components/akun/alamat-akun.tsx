"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pesan } from "@/components/ui/halaman";
import { Tombol } from "@/components/ui/tombol";
import { alamatKosong, formatAlamat, galatAlamat, type GalatAlamat } from "@/lib/alamat";
import { kirim, useAksi } from "@/lib/klien";
import type { Alamat } from "@/lib/tipe";
import { IsianAlamat } from "./isian-alamat";

export function AlamatAkun({ alamat }: { alamat: Alamat | null }) {
  const router = useRouter();
  const { memuat, galat, jalankan } = useAksi();
  const [ubah, setUbah] = useState(false);
  const [isi, setIsi] = useState(alamat ?? alamatKosong);
  const [salah, setSalah] = useState<GalatAlamat>({});

  if (ubah) {
    return (
      <form
        noValidate
        className="grid gap-5"
        onSubmit={async (e) => {
          e.preventDefault();
          const g = galatAlamat(isi);
          setSalah(g);
          if (Object.keys(g).length > 0) return;
          if (await jalankan(() => kirim("/api/akun/alamat", isi, "PUT"))) {
            setUbah(false);
            router.refresh();
          }
        }}
      >
        <IsianAlamat nilai={isi} onUbah={setIsi} galat={salah} />
        {galat && <Pesan nada="galat">{galat}</Pesan>}
        <div className="flex gap-2">
          <Tombol type="submit" memuat={memuat}>
            Simpan alamat
          </Tombol>
          <Tombol varian="polos" onClick={() => setUbah(false)}>
            Batal
          </Tombol>
        </div>
      </form>
    );
  }

  return (
    <div className="grid gap-4 text-sm">
      {alamat ? (
        <p>{formatAlamat(alamat)}</p>
      ) : (
        <p className="text-muted">Simpan alamat sekali, lalu tinggal pilih saat memesan.</p>
      )}
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      <div className="flex gap-2">
        <Tombol
          varian="garis"
          onClick={() => {
            setIsi(alamat ?? alamatKosong);
            setSalah({});
            setUbah(true);
          }}
        >
          {alamat ? "Ubah alamat" : "Tambah alamat"}
        </Tombol>
        {alamat && (
          <Tombol
            varian="polos"
            memuat={memuat}
            onClick={() =>
              jalankan(async () => {
                if (!window.confirm("Hapus alamat dari akunmu? Pesanan yang sudah dibuat tidak berubah.")) return;
                await kirim("/api/akun/alamat", undefined, "DELETE");
                router.refresh();
              })
            }
          >
            Hapus
          </Tombol>
        )}
      </div>
    </div>
  );
}
