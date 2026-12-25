"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pesan } from "@/components/ui/halaman";
import { Isian } from "@/components/ui/isian";
import { JudulKartu, Kartu } from "@/components/ui/kartu";
import { Tombol } from "@/components/ui/tombol";
import { kirim, useAksi } from "@/lib/klien";
import { RENTANG, type IsianPengaturan } from "@/lib/pengaturan";
import { KATEGORI_DASAR, KOLOM_DASAR, LABEL_DASAR } from "@/lib/ukuran";

const keTeks = (n: number) => String(n).replace(".", ",");
const keAngka = (t: string) => (t.trim() ? Number(t.trim().replace(",", ".")) : NaN);
const labelKategori = { pria: "Pria dan umum", wanita: "Wanita", anak: "Anak" };

export function FormPengaturan({ awal }: { awal: IsianPengaturan }) {
  const router = useRouter();
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const [tersimpan, setTersimpan] = useState(false);
  const [isi, setIsi] = useState(() => ({
    ...awal,
    dpPersen: String(awal.dpPersen),
    batasBayarMenit: String(awal.batasBayarMenit),
    batasTanganiJam: String(awal.batasTanganiJam),
    emailAdmin: awal.emailAdmin.join(", "),
  }));
  // Disimpan sebagai teks supaya angka setengah jadi tidak hilang saat diketik.
  const [angka, setAngka] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      KATEGORI_DASAR.flatMap((k) =>
        LABEL_DASAR.flatMap((u) => KOLOM_DASAR.map((_, i) => [`${k}-${u}-${i}`, keTeks(awal.angkaDasar[k][u][i])]))
      )
    )
  );

  type KunciTeks = Exclude<keyof typeof isi, "angkaDasar">;
  const atribut = (kunci: KunciTeks) => ({
    value: isi[kunci],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setTersimpan(false);
      setIsi((x) => ({ ...x, [kunci]: e.target.value }));
    },
  });
  const atributAngka = (kunci: keyof typeof RENTANG) => ({
    ...atribut(kunci),
    type: "number",
    required: true,
    min: RENTANG[kunci].min,
    max: RENTANG[kunci].maks,
  });

  function simpan(e: React.FormEvent) {
    e.preventDefault();
    setTersimpan(false);
    const angkaDasar = Object.fromEntries(
      KATEGORI_DASAR.map((k) => [
        k,
        Object.fromEntries(
          LABEL_DASAR.map((u) => [u, KOLOM_DASAR.map((_, i) => keAngka(angka[`${k}-${u}-${i}`]))])
        ),
      ])
    );
    const salah = Object.entries(angka).find(([, t]) => !(keAngka(t) >= 1 && keAngka(t) <= 300));
    if (salah) {
      const [k, u, i] = salah[0].split("-");
      setGalat(`Isi ${KOLOM_DASAR[Number(i)]} untuk ${k} ${u} dengan angka 1 sampai 300 cm.`);
      return;
    }
    jalankan(async () => {
      await kirim(
        "/api/pengaturan",
        {
          ...isi,
          dpPersen: Number(isi.dpPersen),
          batasBayarMenit: Number(isi.batasBayarMenit),
          batasTanganiJam: Number(isi.batasTanganiJam),
          emailAdmin: isi.emailAdmin.split(/[,;\s]+/).filter(Boolean),
          angkaDasar,
        },
        "PUT"
      );
      setTersimpan(true);
      router.refresh();
    });
  }

  return (
    <form className="grid gap-5" onSubmit={simpan}>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Kartu>
          <JudulKartu>Alamat dan kontak</JudulKartu>
          <div className="grid gap-5">
            <Isian
              label="Alamat singkat"
              required
              maxLength={80}
              bantuan="Tampil di footer, misalnya nama kecamatan dan kota."
              {...atribut("alamat")}
            />
            <Isian label="Alamat lengkap" required maxLength={250} {...atribut("alamatLengkap")} />
            <Isian
              label="Jam buka"
              required
              maxLength={80}
              bantuan="Hanya teks. Pilihan jadwal ukur tetap Senin sampai Sabtu, 09.00–16.00."
              {...atribut("jam")}
            />
            <Isian
              label="Nomor WhatsApp toko"
              inputMode="tel"
              maxLength={20}
              bantuan="Kosongkan untuk memakai nomor dari konfigurasi server."
              {...atribut("whatsapp")}
            />
          </div>
        </Kartu>

        <div className="grid gap-5">
          <Kartu>
            <JudulKartu>Pembayaran dan batas waktu</JudulKartu>
            <div className="grid gap-5 sm:grid-cols-3">
              <Isian label="DP (%)" bantuan="10 sampai 90" {...atributAngka("dpPersen")} />
              <Isian label="Batas bayar (menit)" bantuan="QRIS dan GoPay, 15 sampai 120" {...atributAngka("batasBayarMenit")} />
              <Isian label="Batas tangani (jam)" bantuan="24 sampai 168, lalu batal otomatis" {...atributAngka("batasTanganiJam")} />
            </div>
          </Kartu>
          <Kartu>
            <JudulKartu>Rekening tujuan transfer</JudulKartu>
            <div className="grid gap-5 sm:grid-cols-2">
              <Isian label="Nama bank" maxLength={40} {...atribut("bankNama")} />
              <Isian label="Nomor rekening" inputMode="numeric" maxLength={40} {...atribut("bankNomor")} />
              <Isian
                label="Atas nama"
                maxLength={80}
                className="sm:col-span-2"
                bantuan="Periksa lagi nomornya. Pelanggan mengirim uang ke rekening ini."
                {...atribut("bankAtasNama")}
              />
            </div>
          </Kartu>
          <Kartu>
            <JudulKartu>Kabar untuk admin</JudulKartu>
            <Isian
              label="Email penerima"
              bantuan="Pisahkan dengan koma, maksimal 5. Kosongkan untuk mengirim ke semua akun admin."
              {...atribut("emailAdmin")}
            />
          </Kartu>
        </div>
      </div>

      <Kartu>
        <JudulKartu>Angka dasar ukuran S sampai XXL (cm)</JudulKartu>
        <p className="mb-5 text-sm text-muted">
          Dipakai produk yang belum punya angka sendiri. Angka khusus satu produk diubah di halaman Produk.
        </p>
        <div className="grid gap-8">
          {KATEGORI_DASAR.map((k) => (
            <div key={k} className="overflow-x-auto">
              <table className="w-full min-w-180 text-sm">
                <caption className="mb-2 text-left font-semibold">{labelKategori[k]}</caption>
                <thead>
                  <tr>
                    <th scope="col" className="py-2 pr-3 text-left font-normal text-muted">Ukuran</th>
                    {KOLOM_DASAR.map((nama) => (
                      <th key={nama} scope="col" className="px-1 py-2 text-left font-normal text-muted">
                        {nama}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {LABEL_DASAR.map((u) => (
                    <tr key={u}>
                      <th scope="row" className="pr-3 text-left font-semibold">{u}</th>
                      {KOLOM_DASAR.map((nama, i) => {
                        const kunci = `${k}-${u}-${i}`;
                        return (
                          <td key={nama} className="p-1">
                            <input
                              aria-label={`${nama} ${labelKategori[k]} ${u}`}
                              inputMode="decimal"
                              value={angka[kunci]}
                              onChange={(e) => {
                                setTersimpan(false);
                                setAngka((x) => ({ ...x, [kunci]: e.target.value }));
                              }}
                              className="min-h-11 w-full rounded-tombol border border-line-strong bg-white px-3 tabular-nums"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </Kartu>

      {galat && <Pesan nada="galat">{galat}</Pesan>}
      {tersimpan && <Pesan nada="sukses">Pengaturan tersimpan dan langsung berlaku.</Pesan>}
      <div>
        <Tombol type="submit" memuat={memuat}>
          Simpan pengaturan
        </Tombol>
      </div>
    </form>
  );
}
