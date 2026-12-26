"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { X } from "lucide-react";
import { Pesan } from "@/components/ui/halaman";
import { Area, Isian, Pilihan, PilihanPolos, kelasIsian } from "@/components/ui/isian";
import { JudulKartu, Kartu } from "@/components/ui/kartu";
import { Tombol } from "@/components/ui/tombol";
import { TombolSaring } from "@/components/ui/tombol-saring";
import type { Bahan } from "@/lib/admin-data";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { JENIS_BUSANA } from "@/lib/jenis";
import { kirim, useAksi } from "@/lib/klien";
import type { IsianProduk } from "@/lib/produk-admin";
import {
  KELOMPOK_UKURAN,
  NAMA_UKURAN,
  labelKelompok,
  titikWajib,
  type KelompokUkuran,
} from "@/lib/ukuran";
import { WARNA } from "@/lib/warna";

const keTeks = (n: number) => String(n).replace(".", ",");
const keAngka = (teks: string) => Number(teks.trim().replace(",", "."));

type Tabel = { ukuran: string[]; titik: string[]; nilai: Record<string, string> };
const kunci = (titik: string, ukuran: string) => `${titik}|${ukuran}`;

function tabelAwal(tabel: IsianProduk["tabelUkuran"]): Tabel {
  return {
    ukuran: tabel.map((b) => b.ukuran),
    titik: [...new Set(tabel.flatMap((b) => b.angka.map((a) => a.namaUkuran)))],
    nilai: Object.fromEntries(
      tabel.flatMap((b) => b.angka.map((a) => [kunci(a.namaUkuran, b.ukuran), keTeks(a.nilai)]))
    ),
  };
}

export function FormProdukAdmin({
  id,
  awal,
  kategori,
  bahan,
}: {
  id: string;
  awal: IsianProduk;
  kategori: { _id: string; title: string }[];
  bahan: Bahan[];
}) {
  const router = useRouter();
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const [umum, setUmum] = useState({
    nama: awal.nama,
    deskripsi: awal.deskripsi,
    harga: awal.harga ? awal.harga.toLocaleString("id-ID") : "",
    kategoriId: awal.kategoriId ?? "",
    jenis: awal.jenis,
    kelompokUkuran: awal.kelompokUkuran,
    bahan: awal.bahan,
    warna: awal.warna,
    berat: awal.berat ? String(awal.berat) : "",
    perawatan: awal.perawatan,
    pengerjaan: awal.pengerjaan,
    tersedia: awal.tersedia,
  });
  const [tabel, setTabel] = useState(() => tabelAwal(awal.tabelUkuran));
  const [resep, setResep] = useState(() =>
    awal.kebutuhan.map((k) => ({ materialId: k.materialId, jumlah: keTeks(k.jumlah) }))
  );
  const [info, setInfo] = useState<string | null>(null);
  const ubah = (bagian: Partial<typeof umum>) => setUmum((x) => ({ ...x, ...bagian }));

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setInfo(null);
    const tabelUkuran = tabel.ukuran.map((ukuran) => ({
      ukuran,
      angka: tabel.titik
        .filter((t) => tabel.nilai[kunci(t, ukuran)]?.trim())
        .map((t) => ({ namaUkuran: t, nilai: keAngka(tabel.nilai[kunci(t, ukuran)]) })),
    }));
    if (tabelUkuran.some((b) => b.angka.some((a) => !(a.nilai >= 1 && a.nilai <= 500)))) {
      setGalat("Angka ukuran harus antara 1 dan 500 cm.");
      return;
    }
    const kebutuhan = resep.map((r) => ({ materialId: r.materialId, jumlah: keAngka(r.jumlah) }));
    if (kebutuhan.some((k) => !(k.jumlah > 0))) {
      setGalat("Isi kebutuhan tiap bahan dengan angka lebih dari 0.");
      return;
    }
    const harga = Number(umum.harga.replace(/\D/g, ""));
    const beres = await jalankan(() =>
      kirim(
        `/api/produk/${id}`,
        {
          ...umum,
          berat: Number(umum.berat) || null,
          harga: harga || null,
          kategoriId: umum.kategoriId || null,
          tabelUkuran,
          kebutuhan,
        },
        "PUT"
      )
    );
    if (!beres) return;
    setInfo("Produk tersimpan. Katalog ikut diperbarui.");
    router.refresh();
  }

  return (
    <form onSubmit={simpan} className="grid gap-5">
      <Kartu>
        <JudulKartu>Data produk</JudulKartu>
        <div className="grid gap-5 sm:grid-cols-2">
          <Isian
            label="Nama produk"
            required
            minLength={2}
            maxLength={100}
            value={umum.nama}
            onChange={(e) => ubah({ nama: e.target.value })}
          />
          <Isian
            label="Harga (Rp)"
            inputMode="numeric"
            bantuan="Kosongkan untuk harga konsultasi."
            value={umum.harga}
            onChange={(e) => {
              const n = Number(e.target.value.replace(/\D/g, ""));
              ubah({ harga: n ? n.toLocaleString("id-ID") : "" });
            }}
          />
          <Pilihan
            label="Kategori"
            value={umum.kategoriId}
            onChange={(e) => ubah({ kategoriId: e.target.value })}
          >
            <option value="">Tanpa kategori</option>
            {kategori.map((k) => (
              <option key={k._id} value={k._id}>
                {k.title}
              </option>
            ))}
          </Pilihan>
          <Isian
            label="Jenis busana"
            maxLength={60}
            placeholder="Misalnya Kemeja"
            list="jenis-busana"
            bantuan="Pilih dari daftar supaya muncul di filter katalog."
            value={umum.jenis}
            onChange={(e) => ubah({ jenis: e.target.value })}
          />
          <datalist id="jenis-busana">
            {JENIS_BUSANA.map((j) => (
              <option key={j.slug} value={j.nama} />
            ))}
          </datalist>
          <Pilihan
            className="sm:col-span-2"
            label="Ukuran badan yang dibutuhkan"
            bantuan={`Wajib diisi pelanggan yang memakai ukuran badan sendiri: ${titikWajib([umum.kelompokUkuran]).join(", ")}.`}
            value={umum.kelompokUkuran}
            onChange={(e) => ubah({ kelompokUkuran: e.target.value as KelompokUkuran })}
          >
            {KELOMPOK_UKURAN.map((k) => (
              <option key={k} value={k}>
                {labelKelompok[k]}
              </option>
            ))}
          </Pilihan>
          <Isian
            label="Keterangan bahan"
            maxLength={120}
            bantuan="Teks yang dibaca pelanggan di katalog."
            value={umum.bahan}
            onChange={(e) => ubah({ bahan: e.target.value })}
          />
          <Isian
            label="Estimasi pengerjaan"
            maxLength={60}
            placeholder="Misalnya 3–7 hari"
            value={umum.pengerjaan}
            onChange={(e) => ubah({ pengerjaan: e.target.value })}
          />
          <Isian
            label="Berat per potong (gram)"
            inputMode="numeric"
            bantuan="Opsional. Membantu pelanggan memperkirakan ongkos kirim."
            value={umum.berat}
            onChange={(e) => ubah({ berat: e.target.value.replace(/\D/g, "") })}
          />
          <Isian
            label="Cara merawat"
            maxLength={200}
            placeholder="Misalnya cuci air dingin, setrika suhu sedang"
            bantuan="Opsional. Tampil di detail produk."
            value={umum.perawatan}
            onChange={(e) => ubah({ perawatan: e.target.value })}
          />
          <Area
            className="sm:col-span-2"
            label="Deskripsi"
            maxLength={2000}
            value={umum.deskripsi}
            onChange={(e) => ubah({ deskripsi: e.target.value })}
          />
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-sm font-semibold">Warna</legend>
            <div className="flex flex-wrap gap-2">
              {WARNA.map(({ nama, hex }) => {
                const aktif = umum.warna.includes(nama);
                return (
                  <TombolSaring
                    key={nama}
                    aktif={aktif}
                    contoh={hex}
                    onClick={() =>
                      ubah({ warna: aktif ? umum.warna.filter((w) => w !== nama) : [...umum.warna, nama] })
                    }
                  >
                    {nama}
                  </TombolSaring>
                );
              })}
            </div>
            <p className="mt-1.5 text-sm text-muted">Bisa dipilih pelanggan saat memesan, dan dipakai filter warna di katalog.</p>
          </fieldset>
        </div>
        <label className="mt-5 flex items-center gap-3 text-sm font-semibold">
          <input
            type="checkbox"
            checked={umum.tersedia}
            onChange={(e) => ubah({ tersedia: e.target.checked })}
            className="size-5 accent-olive-deep"
          />
          Dijual di katalog
        </label>
      </Kartu>

      <EditorTabel tabel={tabel} onUbah={setTabel} />
      <EditorResep resep={resep} onUbah={setResep} bahan={bahan} />

      {galat && <Pesan nada="galat">{galat}</Pesan>}
      {info && <Pesan nada="sukses">{info}</Pesan>}
      <div>
        <Tombol type="submit" memuat={memuat}>
          Simpan produk
        </Tombol>
      </div>
    </form>
  );
}

function EditorTabel({ tabel, onUbah }: { tabel: Tabel; onUbah: (t: Tabel) => void }) {
  const [baru, setBaru] = useState("");
  const nama = baru.trim();
  const sudahAda = tabel.ukuran.some((u) => u.toLowerCase() === nama.toLowerCase());
  const sisaTitik = NAMA_UKURAN.filter((n) => !tabel.titik.includes(n));

  function tambah() {
    if (!nama || sudahAda) return;
    onUbah({ ...tabel, ukuran: [...tabel.ukuran, nama] });
    setBaru("");
  }

  return (
    <Kartu>
      <JudulKartu>Pilihan ukuran dan angkanya</JudulKartu>
      <p className="mb-4 text-sm text-muted">
        Angka badan dalam cm. Pelanggan melihatnya saat memilih ukuran, dan angka ini disalin ke pesanan.
      </p>
      {tabel.ukuran.length > 0 && (
        <div className="overflow-x-auto">
          <table className="text-sm">
            <thead>
              <tr>
                <th scope="col" className="min-w-44 py-2 pr-3 text-left font-semibold">
                  Titik ukur
                </th>
                {tabel.ukuran.map((u) => (
                  <th key={u} scope="col" className="min-w-24 px-1 py-2 font-semibold">
                    <span className="flex items-center justify-center gap-1">
                      {u}
                      <button
                        type="button"
                        aria-label={`Hapus ukuran ${u}`}
                        onClick={() => onUbah({ ...tabel, ukuran: tabel.ukuran.filter((x) => x !== u) })}
                        className="grid size-8 place-items-center rounded-tombol hover:bg-linen"
                      >
                        <X aria-hidden className="size-3.5" />
                      </button>
                    </span>
                  </th>
                ))}
                <td />
              </tr>
            </thead>
            <tbody>
              {tabel.titik.map((t) => (
                <tr key={t}>
                  <th scope="row" className="py-1 pr-3 text-left font-normal">
                    {t}
                  </th>
                  {tabel.ukuran.map((u) => (
                    <td key={u} className="p-1">
                      <input
                        aria-label={`${t} ukuran ${u} dalam cm`}
                        inputMode="decimal"
                        value={tabel.nilai[kunci(t, u)] ?? ""}
                        onChange={(e) =>
                          onUbah({ ...tabel, nilai: { ...tabel.nilai, [kunci(t, u)]: e.target.value } })
                        }
                        className={cn(kelasIsian, "min-h-11 px-2 text-center")}
                      />
                    </td>
                  ))}
                  <td>
                    <button
                      type="button"
                      aria-label={`Hapus titik ${t}`}
                      onClick={() => onUbah({ ...tabel, titik: tabel.titik.filter((x) => x !== t) })}
                      className="grid size-11 place-items-center rounded-tombol hover:bg-linen"
                    >
                      <X aria-hidden className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-4">
        <div className="flex items-end gap-2">
          <Isian
            label="Tambah ukuran"
            maxLength={20}
            placeholder="Misalnya XXXL"
            className="w-44"
            value={baru}
            onChange={(e) => setBaru(e.target.value)}
            onKeyDown={(e) => {
              // Enter menambah ukuran, bukan mengirim seluruh formulir.
              if (e.key !== "Enter") return;
              e.preventDefault();
              tambah();
            }}
          />
          <Tombol varian="garis" className="min-h-12" disabled={!nama || sudahAda} onClick={tambah}>
            Tambah
          </Tombol>
        </div>
        {tabel.ukuran.length > 0 && sisaTitik.length > 0 && (
          <Pilihan
            label="Tambah titik ukur"
            className="w-60"
            value=""
            onChange={(e) => e.target.value && onUbah({ ...tabel, titik: [...tabel.titik, e.target.value] })}
          >
            <option value="">Pilih titik ukur</option>
            {sisaTitik.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Pilihan>
        )}
      </div>
      {nama && sudahAda && <p className="mt-2 text-sm text-clay-deep">Ukuran {nama} sudah ada.</p>}
    </Kartu>
  );
}

type Resep = { materialId: string; jumlah: string }[];

function EditorResep({
  resep,
  onUbah,
  bahan,
}: {
  resep: Resep;
  onUbah: (r: Resep) => void;
  bahan: Bahan[];
}) {
  const sisa = bahan.filter((b) => !resep.some((r) => r.materialId === b._id));
  const biaya = resep.reduce((n, r) => {
    const b = bahan.find((x) => x._id === r.materialId);
    return n + (b?.hargaPerSatuan ?? 0) * (keAngka(r.jumlah) || 0);
  }, 0);

  return (
    <Kartu>
      <JudulKartu>Bahan yang dipakai per potong</JudulKartu>
      <p className="mb-4 text-sm text-muted">
        Stok bahan ini berkurang otomatis saat kain dipotong, dan harganya dihitung sebagai biaya bahan di laporan.
      </p>
      {resep.length === 0 && <p className="mb-4 text-sm">Belum ada bahan.</p>}
      <ul className="grid gap-3">
        {resep.map((r, i) => {
          const b = bahan.find((x) => x._id === r.materialId);
          const ganti = (bagian: Partial<Resep[number]>) =>
            onUbah(resep.map((x, j) => (j === i ? { ...x, ...bagian } : x)));
          return (
            <li key={r.materialId} className="flex flex-wrap items-center gap-2">
              <div className="min-w-56 flex-1">
                <PilihanPolos
                  aria-label={`Bahan ${i + 1}`}
                  value={r.materialId}
                  onChange={(e) => ganti({ materialId: e.target.value })}
                >
                  {[...(b ? [b] : []), ...sisa].map((x) => (
                    <option key={x._id} value={x._id}>
                      {x.nama} · {x.warna}
                    </option>
                  ))}
                </PilihanPolos>
              </div>
              <input
                aria-label={`Kebutuhan ${b?.nama ?? "bahan"} per potong`}
                inputMode="decimal"
                value={r.jumlah}
                onChange={(e) => ganti({ jumlah: e.target.value })}
                className={cn(kelasIsian, "w-28")}
              />
              <span className="w-16 text-sm text-muted">{b?.satuan}</span>
              <button
                type="button"
                aria-label={`Hapus ${b?.nama ?? "bahan"}`}
                onClick={() => onUbah(resep.filter((_, j) => j !== i))}
                className="grid size-11 place-items-center rounded-tombol border border-line-strong hover:border-ink"
              >
                <X aria-hidden className="size-4" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {sisa.length > 0 ? (
          <Tombol
            varian="garis"
            onClick={() => onUbah([...resep, { materialId: sisa[0]._id, jumlah: "" }])}
          >
            Tambah bahan
          </Tombol>
        ) : (
          <p className="text-sm text-muted">Semua bahan sudah dipakai. Bahan baru ditambah di Stok bahan.</p>
        )}
        {resep.length > 0 && (
          <p className="text-sm">
            Perkiraan biaya bahan <span className="font-semibold">{formatRupiah(Math.round(biaya))}</span> per potong
          </p>
        )}
      </div>
    </Kartu>
  );
}
