"use client";

import { Isian, Pilihan } from "@/components/ui/isian";
import { PROVINSI, type GalatAlamat } from "@/lib/alamat";
import type { Alamat } from "@/lib/tipe";

/** Kolom alamat yang dipakai akun, pengantaran, dan penagihan. */
export function IsianAlamat({
  nilai,
  onUbah,
  galat = {},
}: {
  nilai: Alamat;
  onUbah: (alamat: Alamat) => void;
  galat?: GalatAlamat;
}) {
  const kolom = (kunci: keyof Alamat) => ({
    value: nilai[kunci] ?? "",
    galat: galat[kunci],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      onUbah({ ...nilai, [kunci]: e.target.value }),
  });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Isian
        className="sm:col-span-2"
        label="Alamat lengkap"
        placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan"
        autoComplete="street-address"
        maxLength={200}
        {...kolom("jalan")}
      />
      <Isian
        className="sm:col-span-2"
        label="Patokan (opsional)"
        placeholder="Misalnya pagar hijau, sebelah masjid"
        maxLength={120}
        {...kolom("patokan")}
      />
      <Isian label="Kecamatan" maxLength={80} autoComplete="address-level3" {...kolom("kecamatan")} />
      <Isian label="Kota / Kabupaten" maxLength={80} autoComplete="address-level2" {...kolom("kota")} />
      <Pilihan label="Provinsi" autoComplete="address-level1" {...kolom("provinsi")}>
        <option value="">Pilih provinsi</option>
        {/* Alamat lama bisa memuat provinsi di luar daftar. */}
        {nilai.provinsi && !PROVINSI.includes(nilai.provinsi) && <option>{nilai.provinsi}</option>}
        {PROVINSI.map((p) => (
          <option key={p}>{p}</option>
        ))}
      </Pilihan>
      <Isian
        label="Kode pos"
        placeholder="5 angka"
        inputMode="numeric"
        autoComplete="postal-code"
        maxLength={5}
        {...kolom("kodePos")}
      />
    </div>
  );
}
