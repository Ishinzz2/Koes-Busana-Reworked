"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pesan } from "@/components/ui/halaman";
import { Isian } from "@/components/ui/isian";
import { Tombol } from "@/components/ui/tombol";
import { kirim, useAksi } from "@/lib/klien";

export function Pengaturan2fa({ aktif }: { aktif: boolean }) {
  const router = useRouter();
  const { memuat, galat, jalankan } = useAksi();
  const [siap, setSiap] = useState<{ rahasia: string; qr: string } | null>(null);
  const [kode, setKode] = useState("");

  const simpan = (aksi: "aktifkan" | "matikan") =>
    jalankan(async () => {
      await kirim("/api/auth/2fa", { aksi, kode });
      setSiap(null);
      setKode("");
      router.refresh();
    });

  if (!aktif && !siap) {
    return (
      <div className="grid gap-4">
        <p className="text-muted">
          Belum aktif. Setelah diaktifkan, masuk ke panel admin butuh kata sandi dan kode 6 angka dari
          ponselmu.
        </p>
        {galat && <Pesan nada="galat">{galat}</Pesan>}
        <div>
          <Tombol
            memuat={memuat}
            onClick={() =>
              jalankan(async () => setSiap(await kirim("/api/auth/2fa", { aksi: "mulai" })))
            }
          >
            Aktifkan
          </Tombol>
        </div>
      </div>
    );
  }

  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        simpan(aktif ? "matikan" : "aktifkan");
      }}
    >
      {siap ? (
        <>
          <p>
            Pindai kode ini dengan aplikasi autentikator seperti Google Authenticator, lalu isi kode yang
            muncul.
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={siap.qr}
            alt="Kode QR untuk aplikasi autentikator"
            width={220}
            height={220}
            className="rounded-kartu border border-line"
          />
          <p className="text-sm text-muted">
            Tidak bisa memindai? Masukkan kunci ini secara manual:{" "}
            <code className="font-semibold break-all text-ink">{siap.rahasia}</code>
          </p>
        </>
      ) : (
        <Pesan nada="sukses" judul="Verifikasi dua langkah aktif">
          Untuk mematikannya, isi kode yang sedang tampil di aplikasi autentikator.
        </Pesan>
      )}
      <Isian
        label="Kode 6 angka"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        required
        value={kode}
        onChange={(e) => setKode(e.target.value.replace(/\D/g, ""))}
      />
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      <div>
        <Tombol type="submit" varian={aktif ? "bahaya" : "utama"} memuat={memuat}>
          {aktif ? "Matikan" : "Simpan dan aktifkan"}
        </Tombol>
      </div>
    </form>
  );
}
