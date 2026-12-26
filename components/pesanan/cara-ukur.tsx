"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Pesan } from "@/components/ui/halaman";
import { Area, Isian, Pilihan } from "@/components/ui/isian";
import { PilihanKartu } from "@/components/ui/pilihan-kartu";
import { Tombol } from "@/components/ui/tombol";
import { labelHubungan } from "@/lib/admin-labels";
import { tanggalWib } from "@/lib/format";
import type { ProfilUkuran } from "@/lib/profil-ukuran";
import { usePengaturan } from "@/components/situs/pengaturan";
import {
  JAM_UKUR,
  MAKS_HARI_UKUR,
  geserTanggal,
  labelCaraUkur,
  labelKelompok,
  type CaraUkur,
} from "@/lib/ukuran";
import { barisLengkap } from "./baris-ukuran";
import type { Draf } from "./draf";
import type { BarisPesan } from "./pemesanan";
import { EditorUkuran } from "./ukuran-badan";

const PILIHAN: { nilai: CaraUkur; judul: string; teks: string }[] = [
  {
    nilai: "standar",
    judul: labelCaraUkur.standar,
    teks: "Pilih S, M, L, dan seterusnya. Angka tiap ukuran tertera di model.",
  },
  {
    nilai: "badan",
    judul: labelCaraUkur.badan,
    teks: "Isi semua ukuran yang dibutuhkan modelmu, atau pakai profil ukuran.",
  },
  {
    nilai: "ditempat",
    judul: labelCaraUkur.ditempat,
    teks: "Datang ke tempat jahit sesuai jadwal, penjahit yang mengukur.",
  },
];

/** Satu pesanan memakai satu cara ukur, jadi S/M/L dan ukuran badan tidak pernah tumpang tindih. */
export function BagianCaraUkur({
  draf,
  ubah,
  baris,
  profil,
  wajib,
  galat,
  custom = false,
  perUkuran,
}: {
  draf: Draf;
  ubah: (ubahan: Partial<Draf>) => void;
  baris: BarisPesan[];
  profil: ProfilUkuran[];
  wajib: string[];
  galat: { ukuran?: string; jadwal?: string };
  /** Desain custom: tanpa ukuran standar, dan catatannya sudah diisi di bagian desain. */
  custom?: boolean;
  /** Desain custom untuk banyak orang: isian jumlah tiap ukuran, menggantikan ukuran standar. */
  perUkuran?: ReactNode;
}) {
  const { toko } = usePengaturan();
  const hariIni = tanggalWib();
  // Titik awal bagi yang badannya mirip satu ukuran, tetapi perlu disesuaikan.
  const acuan = baris.flatMap((b) =>
    b.produk.tabelUkuran
      .filter((t) => t.angka.length > 0)
      .map((t) => ({ kunci: `${b.productId}|${t.ukuran}`, label: `${b.produk.nama} · ${t.ukuran}`, angka: t.angka }))
  );
  const jenis = [...new Set(baris.map((b) => labelKelompok[b.produk.kelompok]))];
  const acuanUnik = [...new Map(acuan.map((a) => [a.kunci, a])).values()];
  const pilihan = !custom
    ? PILIHAN
    : perUkuran
      ? PILIHAN.map((p) =>
          p.nilai === "standar" ? { ...p, judul: "Jumlah per ukuran", teks: "Tulis berapa potong untuk S sampai XXL." } : p
        )
      : PILIHAN.filter((p) => p.nilai !== "standar");

  return (
    <section aria-labelledby="judul-ukuran">
      <h2 id="judul-ukuran" className="mb-1 font-serif text-2xl font-semibold text-ink">
        Cara menentukan ukuran
      </h2>
      <p className="mb-3 text-sm text-muted">
        {custom ? "Pilih salah satu." : "Pilih satu. Berlaku untuk semua model di pesanan ini."}
      </p>
      <PilihanKartu
        label="Cara menentukan ukuran"
        nilai={draf.caraUkur}
        onUbah={(caraUkur) => ubah({ caraUkur })}
        pilihan={pilihan}
      />

      {draf.caraUkur === "standar" && perUkuran && (
        <div className="mt-4 rounded-panel border border-line bg-panel p-5">{perUkuran}</div>
      )}

      {draf.caraUkur === "badan" && (
        <div className="mt-4 grid gap-5 rounded-panel border border-line bg-panel p-5">
          {profil.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold">Pakai profil tersimpan</p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {profil.map((p) => (
                  <li
                    key={p._id}
                    className="flex items-center justify-between gap-3 rounded-kartu border border-line bg-white p-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-ink">{p.namaPemakai}</p>
                      <p className="text-xs text-muted">
                        {labelHubungan[p.hubungan]} · {p.ukuran.length} ukuran
                      </p>
                    </div>
                    <Tombol
                      varian="garis"
                      className="min-h-9 px-3 text-xs"
                      aria-label={`Pakai ukuran ${p.namaPemakai}`}
                      onClick={() => ubah({ ukuranBadan: barisLengkap(p.ukuran) })}
                    >
                      Pakai
                    </Tombol>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {acuanUnik.length > 0 && (
            <Pilihan
              label="Mulai dari angka ukuran standar (opsional)"
              bantuan="Mengisi angka di bawah, lalu ubah bagian yang berbeda dari badanmu."
              value=""
              onChange={(e) => {
                const a = acuanUnik.find((x) => x.kunci === e.target.value);
                if (a) ubah({ ukuranBadan: barisLengkap(a.angka.map((u) => ({ ...u, satuan: "cm" }))) });
              }}
            >
              <option value="">Pilih model dan ukuran</option>
              {acuanUnik.map((a) => (
                <option key={a.kunci} value={a.kunci}>
                  {a.label}
                </option>
              ))}
            </Pilihan>
          )}
          <div>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold">Ukuran badan</p>
              <Link href="/panduan-ukuran" target="_blank" className="text-sm font-semibold underline">
                Cara mengukur
              </Link>
            </div>
            {baris.length === 0 ? (
              <p className="text-sm text-muted">
                Pilih {custom ? "jenis baju" : "model"} dulu. Ukuran yang perlu diisi mengikuti jenis pakaiannya.
              </p>
            ) : (
              <>
                <p className="mb-1 text-sm">
                  Untuk <span className="font-semibold">{jenis.join(", ")}</span>. Semua wajib diisi agar
                  penjahit bisa membuat polanya.
                </p>
                <EditorUkuran
                  baris={draf.ukuranBadan}
                  wajib={wajib}
                  diperiksa={Boolean(galat.ukuran)}
                  onUbah={(ukuranBadan) => ubah({ ukuranBadan })}
                />
              </>
            )}
          </div>
          {galat.ukuran && (
            <div data-galat tabIndex={-1} className="outline-none">
              <Pesan nada="galat">{galat.ukuran}</Pesan>
            </div>
          )}
        </div>
      )}

      {draf.caraUkur === "ditempat" && (
        <div className="mt-4 grid gap-4 rounded-panel border border-line bg-panel p-5">
          <p className="text-sm">
            <span className="font-semibold">{toko.alamatLengkap}</span>
            <br />
            <span className="text-muted">{toko.jam}</span>
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Isian
              label="Tanggal datang"
              type="date"
              min={geserTanggal(hariIni, 1)}
              max={geserTanggal(hariIni, MAKS_HARI_UKUR)}
              value={draf.jadwalUkur.tanggal}
              galat={galat.jadwal}
              onChange={(e) => ubah({ jadwalUkur: { ...draf.jadwalUkur, tanggal: e.target.value } })}
            />
            <Pilihan
              label="Jam datang"
              value={draf.jadwalUkur.jam}
              onChange={(e) => ubah({ jadwalUkur: { ...draf.jadwalUkur, jam: e.target.value } })}
            >
              <option value="">Pilih jam</option>
              {JAM_UKUR.map((j) => (
                <option key={j} value={j}>
                  {j} WIB
                </option>
              ))}
            </Pilihan>
          </div>
          <p className="text-sm text-muted">
            Kain dipotong setelah badanmu diukur. Bila jadwal perlu diubah, kabari kami lewat WhatsApp.
          </p>
        </div>
      )}

      {!custom && (
        <Area
          className="mt-5"
          label="Catatan jahit (opsional)"
          maxLength={1000}
          placeholder={
            draf.caraUkur === "standar"
              ? "Misalnya ukuran M, tetapi lengan dipanjangkan 2 cm"
              : "Misalnya kancing kayu, potongan agak longgar"
          }
          value={draf.catatan}
          onChange={(e) => ubah({ catatan: e.target.value })}
        />
      )}
    </section>
  );
}
