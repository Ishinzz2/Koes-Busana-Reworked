"use client";

import Link from "next/link";
import { useState } from "react";
import { Pesan } from "@/components/ui/halaman";
import { Isian } from "@/components/ui/isian";
import { IsianSandi } from "@/components/ui/isian-sandi";
import { Tombol } from "@/components/ui/tombol";
import { GalatKlien, kirim, muatPenuh, useAksi } from "@/lib/klien";

export function FormMasuk({ lanjut }: { lanjut: string }) {
  const { memuat, galat, jalankan } = useAksi();
  const [butuhKode, setButuhKode] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [kodeTotp, setKodeTotp] = useState("");
  const [ingat, setIngat] = useState(false);

  async function masuk(e: React.FormEvent) {
    e.preventDefault();
    await jalankan(async () => {
      try {
        await kirim("/api/auth/login", { email, password, ingat, kodeTotp: butuhKode ? kodeTotp : "" });
      } catch (g) {
        if (g instanceof GalatKlien && g.data.butuh2fa && !butuhKode) {
          setButuhKode(true);
          return;
        }
        throw g;
      }
      // Muat penuh supaya semua komponen membaca sesi baru.
      await muatPenuh(lanjut);
    });
  }

  return (
    <form onSubmit={masuk} className="grid gap-5">
      {galat && (
        <Pesan nada="galat">
          {galat}

        </Pesan>
      )}
      {butuhKode ? (
        <>
          <Isian
            label="Kode dari aplikasi autentikator"
            bantuan="Kode 6 angka ini berganti setiap 30 detik."
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            autoFocus
            value={kodeTotp}
            onChange={(e) => setKodeTotp(e.target.value.replace(/\D/g, ""))}
          />
          <Tombol type="submit" memuat={memuat}>
            Verifikasi
          </Tombol>
          <Tombol varian="polos" onClick={() => setButuhKode(false)}>
            Kembali
          </Tombol>
        </>
      ) : (
        <>
          <Isian
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="nama@email.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <IsianSandi
            label="Kata sandi"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="flex items-center justify-between gap-4 text-sm">
            <label className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                checked={ingat}
                onChange={(e) => setIngat(e.target.checked)}
                className="size-4 accent-olive-deep"
              />
              Ingat saya di perangkat ini
            </label>
            <Link href="/lupa-sandi" className="flex min-h-11 items-center font-semibold underline">
              Lupa sandi?
            </Link>
          </div>
          <Tombol type="submit" memuat={memuat}>
            Masuk
          </Tombol>
          <p className="text-sm text-muted">
            Belum punya akun?{" "}
            <Link
              href={`/daftar?lanjut=${encodeURIComponent(lanjut)}`}
              className="font-semibold text-ink underline"
            >
              Daftar
            </Link>
          </p>
        </>
      )}
    </form>
  );
}
