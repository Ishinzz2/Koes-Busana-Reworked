"use client";

import { useState } from "react";
import { Pesan } from "@/components/ui/halaman";
import { Area, Isian, Pilihan } from "@/components/ui/isian";
import { PilihanKartu } from "@/components/ui/pilihan-kartu";
import { Tombol } from "@/components/ui/tombol";
import { usePengaturan } from "@/components/situs/pengaturan";
import { MAKS_GAMBAR_REVISI } from "@/lib/bukti";
import { ANGGARAN, MAKS_POTONG_CUSTOM, type Anggaran } from "@/lib/desain";
import { tanggalWib } from "@/lib/format";
import { JENIS_BUSANA, PEMAKAI, jenisDariSlug, labelPemakai, type Pemakai } from "@/lib/jenis";
import { kirim, muatPenuh, useAksi } from "@/lib/klien";
import type { ProfilUkuran } from "@/lib/profil-ukuran";
import { LABEL_DASAR, geserTanggal, tabelUkuranProduk, titikWajib, type AngkaDasar } from "@/lib/ukuran";
import { barisLengkap, barisTampil, keUkuran } from "./baris-ukuran";
import { BagianCaraUkur } from "./cara-ukur";
import { alamatKirimDari, alamatTagihanDari, drafKosong, namaPenerimaDari, type Draf } from "./draf";
import { galatPemesanan } from "./form-pemesanan";
import type { BarisPesan } from "./pemesanan";
import { BagianPengantaran, type Pemesan } from "./pengantaran";
import { TabelUkuran } from "./tabel-ukuran";
import { PilihGambar, useGambar } from "./unggah-gambar";

const kelasJudul = "mb-3 font-serif text-2xl font-semibold text-ink";
const MIN_CERITA = 10;
/** Seragam biasanya untuk banyak orang, jadi ukurannya boleh ditulis sebagai jumlah S sampai XXL. */
const SERAGAM = "seragam";

export function FormDesain({
  awal,
  pemesan,
  profil,
  angkaDasar,
  bolehFoto,
}: {
  awal: { jenis: string; untuk: Pemakai };
  pemesan: Pemesan;
  profil: ProfilUkuran[];
  angkaDasar: AngkaDasar;
  /** False bila penyimpanan foto belum aktif di server. */
  bolehFoto: boolean;
}) {
  const { toko } = usePengaturan();
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const [galatFoto, setGalatFoto] = useState<string | null>(null);
  const unggahan = useGambar(setGalatFoto);
  const [diperiksa, setDiperiksa] = useState(false);
  const [isi, setIsi] = useState({
    ...awal,
    jumlah: "1",
    deskripsi: "",
    bahan: "",
    anggaran: "" as Anggaran | "",
    dibutuhkan: "",
  });
  const [draf, setDraf] = useState<Draf>(() => ({
    ...drafKosong,
    caraUkur: awal.jenis === SERAGAM ? "standar" : "ditempat",
    noWhatsapp: pemesan.noWhatsapp,
    ukuranBadan: barisLengkap(),
  }));
  const ubahDraf = (ubahan: Partial<Draf>) => setDraf((d) => ({ ...d, ...ubahan }));
  const [potong, setPotong] = useState<Record<string, string>>({});

  function ubahJenis(slug: string, untuk = isi.untuk) {
    setIsi({ ...isi, untuk, jenis: slug });
    if (slug === SERAGAM) ubahDraf({ caraUkur: "standar" });
    else if (draf.caraUkur === "standar") ubahDraf({ caraUkur: "ditempat" });
  }

  const jenis = jenisDariSlug(isi.jenis);
  const seragam = isi.jenis === SERAGAM;
  const perUkuran = seragam && draf.caraUkur === "standar";
  const rincian = LABEL_DASAR.map((ukuran) => ({ ukuran, jumlah: Number(potong[ukuran] ?? "") || 0 })).filter(
    (r) => r.jumlah > 0
  );
  const totalPotong = perUkuran ? rincian.reduce((n, r) => n + r.jumlah, 0) : Number(isi.jumlah);
  const wajib = jenis ? titikWajib([jenis.kelompok]) : [];
  // Bagian cara ukur bekerja dengan produk; di sini produknya dibentuk dari jenis baju.
  const baris: BarisPesan[] = jenis
    ? [
        {
          kunci: jenis.slug,
          productId: jenis.slug,
          ukuran: null,
          warna: null,
          jumlah: 1,
          produk: {
            id: jenis.slug,
            slug: "",
            nama: jenis.nama,
            kategori: labelPemakai[isi.untuk],
            harga: null,
            ukuran: [],
            warna: [],
            tabelUkuran: tabelUkuranProduk(
              { sizes: [...LABEL_DASAR], kelompokUkuran: jenis.kelompok, kategoriSlug: isi.untuk },
              angkaDasar
            ),
            kelompok: jenis.kelompok,
            foto: null,
            pengerjaan: null,
          },
        },
      ]
    : [];

  function periksa() {
    const g = galatPemesanan(draf, pemesan, wajib);
    // Tidak ada produk katalog yang dipilih di form ini.
    delete g.produk;
    const jumlahSah =
      Number.isInteger(totalPotong) && totalPotong >= 1 && totalPotong <= MAKS_POTONG_CUSTOM;
    return {
      ...g,
      ...(!jenis && { jenis: "Pilih jenis bajunya." }),
      ...(isi.deskripsi.trim().length < MIN_CERITA && {
        deskripsi: "Ceritakan modelnya, minimal satu kalimat pendek.",
      }),
      ...(!jumlahSah && {
        jumlah: perUkuran
          ? `Isi jumlah untuk minimal satu ukuran, paling banyak ${MAKS_POTONG_CUSTOM} potong.`
          : `Isi 1 sampai ${MAKS_POTONG_CUSTOM}.`,
      }),
    } as typeof g & { jenis?: string; deskripsi?: string; jumlah?: string };
  }
  const salah: ReturnType<typeof periksa> = diperiksa ? periksa() : {};

  function simpan(e: React.FormEvent) {
    e.preventDefault();
    setDiperiksa(true);
    setGalat(null);
    if (Object.keys(periksa()).length > 0) {
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>("[aria-invalid=true], [data-galat]")?.focus()
      );
      return;
    }
    if (unggahan.terlaluBesar()) return;
    jalankan(async () => {
      const form = new FormData();
      form.set(
        "data",
        JSON.stringify({
          desain: {
            jenis: isi.jenis,
            untuk: isi.untuk,
            deskripsi: isi.deskripsi,
            bahan: isi.bahan.trim() || null,
            anggaran: isi.anggaran || null,
            dibutuhkan: isi.dibutuhkan || null,
          },
          jumlah: totalPotong,
          rincian: perUkuran ? rincian : null,
          namaPemesan: namaPenerimaDari(draf, pemesan.nama),
          noWhatsapp: draf.noWhatsapp,
          pengambilan: draf.pengambilan,
          alamatKirim: alamatKirimDari(draf, pemesan.alamat),
          alamatPenagihan: alamatTagihanDari(draf, pemesan.alamat),
          caraUkur: draf.caraUkur,
          ukuranBadan: draf.caraUkur === "badan" ? keUkuran(barisTampil(draf.ukuranBadan, wajib)) : [],
          jadwalUkur: draf.caraUkur === "ditempat" ? draf.jadwalUkur : null,
        })
      );
      unggahan.isiForm(form);
      const { nomorPesanan } = await kirim<{ nomorPesanan: string }>("/api/pesanan/desain", form);
      await muatPenuh(`/pesanan-saya/${nomorPesanan}?baru=1`);
    });
  }

  return (
    <form noValidate onSubmit={simpan} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8">
      <section aria-labelledby="judul-desain">
        <h2 id="judul-desain" className={kelasJudul}>
          Desainmu
        </h2>
        <div className="grid gap-5 rounded-panel border border-line bg-panel p-4 sm:grid-cols-2 md:p-5">
          <Pilihan
            label="Untuk"
            value={isi.untuk}
            onChange={(e) => {
              const untuk = e.target.value as Pemakai;
              // Jenis yang tidak ada untuk pemakai baru dikosongkan supaya dipilih ulang.
              ubahJenis(jenis?.untuk.includes(untuk) ? isi.jenis : "", untuk);
            }}
          >
            {PEMAKAI.map((p) => (
              <option key={p} value={p}>
                {labelPemakai[p]}
              </option>
            ))}
          </Pilihan>
          <Pilihan
            label="Jenis baju"
            value={isi.jenis}
            galat={salah.jenis}
            onChange={(e) => ubahJenis(e.target.value)}
          >
            <option value="">Pilih jenis</option>
            {JENIS_BUSANA.filter((j) => j.untuk.includes(isi.untuk)).map((j) => (
              <option key={j.slug} value={j.slug}>
                {j.nama}
              </option>
            ))}
          </Pilihan>
          <Area
            className="sm:col-span-2"
            label="Ceritakan modelnya"
            rows={4}
            maxLength={2000}
            placeholder={
              seragam
                ? "Misalnya kemeja kantor lengan pendek warna biru tua, logo di dada kiri, kancing senada"
                : "Misalnya kebaya kutu baru warna sage, lengan tiga perempat, dipakai untuk wisuda"
            }
            value={isi.deskripsi}
            galat={salah.deskripsi}
            onChange={(e) => setIsi({ ...isi, deskripsi: e.target.value })}
          />
          {bolehFoto ? (
            <fieldset className="grid gap-3 sm:col-span-2">
              <legend className="mb-1 text-sm font-semibold">
                {seragam ? "Gambar desain, logo, atau foto contoh" : "Foto referensi"}{" "}
                <span className="font-normal text-muted">(opsional, maksimal {MAKS_GAMBAR_REVISI})</span>
              </legend>
              <PilihGambar unggahan={unggahan} contohCatatan="Misalnya suka bagian kerahnya, warnanya tidak" />
              {galatFoto && <Pesan nada="galat">{galatFoto}</Pesan>}
            </fieldset>
          ) : (
            <p className="text-sm text-muted sm:col-span-2">
              Foto referensi bisa dikirim lewat WhatsApp setelah permintaan ini tersimpan.
            </p>
          )}
          {!perUkuran && (
            <Isian
              label="Jumlah (potong)"
              type="number"
              min={1}
              max={MAKS_POTONG_CUSTOM}
              value={isi.jumlah}
              galat={salah.jumlah}
              onChange={(e) => setIsi({ ...isi, jumlah: e.target.value })}
            />
          )}
          <Isian
            label="Dibutuhkan tanggal (opsional)"
            type="date"
            min={geserTanggal(tanggalWib(), 1)}
            value={isi.dibutuhkan}
            onChange={(e) => setIsi({ ...isi, dibutuhkan: e.target.value })}
          />
          <Isian
            label="Bahan yang diinginkan (opsional)"
            maxLength={200}
            placeholder="Misalnya brokat, atau minta saran"
            value={isi.bahan}
            onChange={(e) => setIsi({ ...isi, bahan: e.target.value })}
          />
          <Pilihan
            label="Kisaran anggaran (opsional)"
            value={isi.anggaran}
            onChange={(e) => setIsi({ ...isi, anggaran: e.target.value as Anggaran | "" })}
          >
            <option value="">Belum ditentukan</option>
            {Object.entries(ANGGARAN).map(([nilai, label]) => (
              <option key={nilai} value={nilai}>
                {label} per potong
              </option>
            ))}
          </Pilihan>
        </div>
      </section>

      <BagianCaraUkur
        custom
        draf={draf}
        ubah={ubahDraf}
        baris={baris}
        profil={profil}
        wajib={wajib}
        galat={salah}
        perUkuran={
          seragam && (
            <div className="grid gap-4">
              <div role="group" aria-label="Jumlah potong per ukuran" className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                {LABEL_DASAR.map((u) => (
                  <Isian
                    key={u}
                    label={u}
                    inputMode="numeric"
                    placeholder="0"
                    maxLength={3}
                    aria-invalid={salah.jumlah ? true : undefined}
                    value={potong[u] ?? ""}
                    onChange={(e) => setPotong({ ...potong, [u]: e.target.value.replace(/\D/g, "") })}
                  />
                ))}
              </div>
              <p aria-live="polite" className="text-sm font-semibold">
                Total {totalPotong} potong
              </p>
              {salah.jumlah && <Pesan nada="galat">{salah.jumlah}</Pesan>}
              {baris[0] && <TabelUkuran tabel={baris[0].produk.tabelUkuran} />}
              <p className="text-sm text-muted">
                Ada yang di luar ukuran ini? Tulis di cerita modelnya, dan kami bahas sebelum menetapkan harga.
              </p>
            </div>
          )
        }
      />

      <section aria-labelledby="judul-terima">
        <h2 id="judul-terima" className={kelasJudul}>
          Cara menerima
        </h2>
        <PilihanKartu
          label="Cara menerima"
          nilai={draf.pengambilan}
          onUbah={(pengambilan) => ubahDraf({ pengambilan })}
          pilihan={[
            { nilai: "kirim", judul: "Kirim ke alamat", teks: "Belum termasuk ongkos kirim." },
            { nilai: "ambil", judul: "Ambil di butik", teks: toko.ringkas },
          ]}
        />
      </section>

      <BagianPengantaran draf={draf} ubah={ubahDraf} pemesan={pemesan} galat={salah} bolehSimpanAlamat={false} />

      <div className="grid gap-3">
        {galat && <Pesan nada="galat">{galat}</Pesan>}
        <Tombol type="submit" memuat={memuat} className="min-h-12 w-full text-base">
          Kirim permintaan
        </Tombol>
        <p className="text-sm text-muted">Belum ada yang perlu dibayar sampai harganya kamu setujui.</p>
      </div>
    </form>
  );
}
