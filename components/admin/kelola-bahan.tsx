"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Pesan } from "@/components/ui/halaman";
import { Isian } from "@/components/ui/isian";
import { Tombol } from "@/components/ui/tombol";
import type { Bahan } from "@/lib/admin-data";
import { kirim, useAksi } from "@/lib/klien";

const SATUAN = ["meter", "yard", "buah", "lembar", "roll", "kilogram", "gram", "pak"];

/** "1.500,5" atau "1500.5" menjadi 1500.5; kosong menjadi 0. */
const keAngka = (teks: string) => {
  const bersih = teks.trim().replace(/\./g, "").replace(",", ".");
  return bersih === "" ? 0 : Number(bersih);
};

export function TambahBahan() {
  const router = useRouter();
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const [buka, setBuka] = useState(false);
  const kosong = {
    nama: "",
    warna: "",
    satuan: "meter",
    satuanLain: "",
    stokAwal: "",
    batasMinimum: "",
    harga: "",
  };
  const [isi, setIsi] = useState(kosong);
  const ubah = (bagian: Partial<typeof isi>) => setIsi((x) => ({ ...x, ...bagian }));
  const lainnya = isi.satuan === "lainnya";

  return (
    <>
      <Tombol varian="garis" onClick={() => setBuka(true)}>
        Tambah bahan
      </Tombol>
      <Dialog buka={buka} onTutup={() => setBuka(false)} judul="Tambah bahan baku">
        <form
          className="grid gap-5"
          onSubmit={async (e) => {
            e.preventDefault();
            const angka = [isi.stokAwal, isi.batasMinimum, isi.harga].map(keAngka);
            if (angka.some((n) => !Number.isFinite(n) || n < 0)) {
              setGalat("Stok, batas minimum, dan harga harus berupa angka.");
              return;
            }
            const beres = await jalankan(() =>
              kirim("/api/inventaris/bahan", {
                nama: isi.nama,
                warna: isi.warna,
                satuan: lainnya ? isi.satuanLain : isi.satuan,
                stokAwal: angka[0],
                batasMinimum: angka[1],
                hargaPerSatuan: Math.round(angka[2]),
              }),
            );
            if (!beres) return;
            setIsi(kosong);
            setBuka(false);
            router.refresh();
          }}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <Isian
              label="Nama bahan"
              required
              minLength={2}
              maxLength={120}
              placeholder="Misalnya Kain Satin"
              value={isi.nama}
              onChange={(e) => ubah({ nama: e.target.value })}
            />
            <Isian
              label="Warna atau varian"
              required
              maxLength={80}
              placeholder="Misalnya Merah marun"
              value={isi.warna}
              onChange={(e) => ubah({ warna: e.target.value })}
            />
            <div>
              <label htmlFor="satuan-bahan" className="mb-1.5 block text-sm font-semibold">
                Satuan
              </label>
              <select
                id="satuan-bahan"
                value={isi.satuan}
                onChange={(e) => ubah({ satuan: e.target.value })}
                className="block min-h-12 w-full rounded-tombol border border-line-strong bg-white px-4 text-base"
              >
                {SATUAN.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
                <option value="lainnya">Lainnya…</option>
              </select>
            </div>
            {lainnya && (
              <Isian
                label="Nama satuan"
                required
                maxLength={30}
                placeholder="Misalnya gulung"
                value={isi.satuanLain}
                onChange={(e) => ubah({ satuanLain: e.target.value })}
              />
            )}
            <Isian
              label="Stok awal"
              inputMode="decimal"
              placeholder="0"
              value={isi.stokAwal}
              onChange={(e) => ubah({ stokAwal: e.target.value })}
            />
            <Isian
              label="Batas minimum"
              inputMode="decimal"
              placeholder="0"
              bantuan="Bahan ditandai menipis di bawah angka ini."
              value={isi.batasMinimum}
              onChange={(e) => ubah({ batasMinimum: e.target.value })}
            />
            <Isian
              label="Harga beli per satuan (Rp)"
              inputMode="numeric"
              placeholder="0"
              bantuan="Dipakai laporan untuk menghitung biaya bahan."
              value={isi.harga}
              onChange={(e) => ubah({ harga: e.target.value })}
            />
          </div>
          {galat && <Pesan nada="galat">{galat}</Pesan>}
          <Tombol type="submit" memuat={memuat}>
            Simpan bahan
          </Tombol>
        </form>
      </Dialog>
    </>
  );
}

export function UbahBahan({ bahan }: { bahan: Bahan }) {
  const router = useRouter();
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const [buka, setBuka] = useState(false);
  const [batas, setBatas] = useState(String(bahan.batasMinimum));
  const [harga, setHarga] = useState(String(bahan.hargaPerSatuan));

  return (
    <>
      <button
        type="button"
        onClick={() => setBuka(true)}
        aria-label={`Ubah ${bahan.nama} ${bahan.warna}`}
        className="-my-2 inline-flex min-h-9 items-center font-semibold underline"
      >
        Ubah
      </button>
      <Dialog buka={buka} onTutup={() => setBuka(false)} judul={`Ubah ${bahan.nama} · ${bahan.warna}`}>
        <form
          className="grid gap-5"
          onSubmit={async (e) => {
            e.preventDefault();
            const [b, h] = [batas, harga].map(keAngka);
            if (![b, h].every((n) => Number.isFinite(n) && n >= 0)) {
              setGalat("Batas minimum dan harga harus berupa angka.");
              return;
            }
            const beres = await jalankan(() =>
              kirim(
                `/api/inventaris/bahan/${bahan._id}`,
                { batasMinimum: b, hargaPerSatuan: Math.round(h) },
                "PATCH",
              ),
            );
            if (!beres) return;
            setBuka(false);
            router.refresh();
          }}
        >
          <Isian
            label={`Batas minimum (${bahan.satuan})`}
            inputMode="decimal"
            value={batas}
            onChange={(e) => setBatas(e.target.value)}
          />
          <Isian
            label={`Harga beli per ${bahan.satuan} (Rp)`}
            inputMode="numeric"
            value={harga}
            bantuan="Perubahan harga berlaku untuk perhitungan laporan berikutnya."
            onChange={(e) => setHarga(e.target.value)}
          />
          <p className="text-sm text-muted">Stok diubah lewat formulir mutasi agar tercatat di riwayat.</p>
          {galat && <Pesan nada="galat">{galat}</Pesan>}
          <Tombol type="submit" memuat={memuat}>
            Simpan
          </Tombol>
        </form>
      </Dialog>
    </>
  );
}
