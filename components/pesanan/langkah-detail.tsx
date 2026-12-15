"use client";

import { Area, Isian } from "@/components/ui/isian";
import { Pesan } from "@/components/ui/halaman";
import { JudulKartu, Kartu } from "@/components/ui/kartu";
import { PilihanKartu } from "@/components/ui/pilihan-kartu";
import { Tombol } from "@/components/ui/tombol";
import { labelHubungan } from "@/lib/admin-labels";
import type { ProfilUkuran } from "@/lib/profil-ukuran";
import { toko } from "@/lib/site";
import type { Alamat } from "@/lib/tipe";
import type { Draf } from "./draf";
import type { BarisPesan } from "./pemesanan";
import { RingkasanPesan } from "./ringkasan";
import { EditorUkuran, dariProfil, galatUkuran } from "./ukuran-badan";

export type GalatDetail = Partial<
  Record<"namaPemesan" | "noWhatsapp" | "ukuran" | keyof Alamat, string>
>;

/** Validasi cepat di browser; server tetap memeriksa ulang semuanya. */
export function galatDetail(d: Draf): GalatDetail {
  const g: GalatDetail = {};
  if (d.namaPemesan.trim().length < 2) g.namaPemesan = "Nama lengkap wajib diisi.";
  const digit = d.noWhatsapp.replace(/\D/g, "").length;
  if (digit < 9 || digit > 15) g.noWhatsapp = "Isi nomor WhatsApp yang aktif, 9 sampai 15 angka.";
  const ukuran = galatUkuran(d.ukuranBadan);
  if (ukuran) g.ukuran = ukuran;
  if (d.pengambilan === "kirim") {
    const a = d.alamatKirim;
    if (a.jalan.trim().length < 5) g.jalan = "Tulis nama jalan dan nomor rumah.";
    if (a.kecamatan.trim().length < 2) g.kecamatan = "Kecamatan wajib diisi.";
    if (a.kota.trim().length < 2) g.kota = "Kota atau kabupaten wajib diisi.";
    if (a.provinsi.trim().length < 2) g.provinsi = "Provinsi wajib diisi.";
    if (!/^\d{5}$/.test(a.kodePos.trim())) g.kodePos = "Kode pos harus 5 angka.";
  }
  return g;
}

export function LangkahDetail({
  draf,
  ubah,
  baris,
  profil,
  galat,
  onKembali,
  onLanjut,
}: {
  draf: Draf;
  ubah: (ubahan: Partial<Draf>) => void;
  baris: BarisPesan[];
  profil: ProfilUkuran[];
  galat: GalatDetail;
  onKembali: () => void;
  onLanjut: () => void;
}) {
  const alamat = (kunci: keyof Alamat) => ({
    value: draf.alamatKirim[kunci],
    galat: galat[kunci],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      ubah({ alamatKirim: { ...draf.alamatKirim, [kunci]: e.target.value } }),
  });

  return (
    <form
      noValidate
      className="grid items-start gap-6 lg:grid-cols-[1fr_24rem]"
      onSubmit={(e) => {
        e.preventDefault();
        onLanjut();
      }}
    >
      <div className="grid gap-5">
        <Kartu>
          <JudulKartu>Data pemesan</JudulKartu>
          <div className="grid gap-5 sm:grid-cols-2">
            <Isian
              label="Nama lengkap"
              autoComplete="name"
              maxLength={80}
              value={draf.namaPemesan}
              galat={galat.namaPemesan}
              onChange={(e) => ubah({ namaPemesan: e.target.value })}
            />
            <Isian
              label="Nomor WhatsApp"
              type="tel"
              autoComplete="tel"
              maxLength={20}
              placeholder="0812 3456 7890"
              value={draf.noWhatsapp}
              galat={galat.noWhatsapp}
              onChange={(e) => ubah({ noWhatsapp: e.target.value })}
            />
            <Area
              className="sm:col-span-2"
              label="Catatan model (opsional)"
              maxLength={1000}
              placeholder="Misalnya lengan panjang, kancing kayu, warna natural"
              value={draf.catatan}
              onChange={(e) => ubah({ catatan: e.target.value })}
            />
          </div>
        </Kartu>

        <Kartu>
          <JudulKartu aksi={<span className="text-sm text-muted">Opsional</span>}>Ukuran badan</JudulKartu>
          {profil.length > 0 && (
            <div className="mb-5">
              <p className="mb-2 text-sm font-semibold">Pakai profil tersimpan</p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {profil.map((p) => (
                  <li
                    key={p._id}
                    className="flex items-center justify-between gap-3 rounded-kartu border border-line bg-white p-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold">{p.namaPemakai}</p>
                      <p className="text-muted">
                        {labelHubungan[p.hubungan]} · {p.ukuran.length} ukuran
                      </p>
                    </div>
                    <Tombol
                      varian="garis"
                      className="px-3"
                      aria-label={`Pakai ukuran ${p.namaPemakai}`}
                      onClick={() => ubah({ ukuranBadan: dariProfil(p.ukuran) })}
                    >
                      Pakai
                    </Tombol>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <EditorUkuran
            baris={draf.ukuranBadan}
            onUbah={(ukuranBadan) => ubah({ ukuranBadan })}
          />
          {galat.ukuran && (
            <div data-galat tabIndex={-1} className="mt-3 outline-none">
              <Pesan nada="galat">{galat.ukuran}</Pesan>
            </div>
          )}
          <p className="mt-3 text-sm text-muted">
            Ukur dengan pita meteran di atas pakaian yang pas. Bila pesanan untuk beberapa orang, tulis
            ukuran orang lain di catatan.
          </p>
        </Kartu>

        <Kartu>
          <JudulKartu>Pengambilan</JudulKartu>
          <PilihanKartu
            label="Cara menerima pesanan"
            nilai={draf.pengambilan}
            onUbah={(pengambilan) => ubah({ pengambilan })}
            pilihan={[
              { nilai: "ambil", judul: "Ambil di tempat", teks: toko.ringkas },
              {
                nilai: "kirim",
                judul: "Kirim ke alamat",
                teks: "Ongkos kirim ditanggung pemesan dan masuk ke tagihan. Resi diberikan setelah dikirim.",
              },
            ]}
          />
          {draf.pengambilan === "kirim" && (
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Isian
                className="sm:col-span-2"
                label="Jalan dan nomor rumah"
                autoComplete="street-address"
                maxLength={200}
                {...alamat("jalan")}
              />
              <Isian label="Kecamatan" maxLength={80} {...alamat("kecamatan")} />
              <Isian
                label="Kota atau kabupaten"
                autoComplete="address-level2"
                maxLength={80}
                {...alamat("kota")}
              />
              <Isian
                label="Provinsi"
                autoComplete="address-level1"
                maxLength={80}
                {...alamat("provinsi")}
              />
              <Isian
                label="Kode pos"
                autoComplete="postal-code"
                inputMode="numeric"
                maxLength={5}
                {...alamat("kodePos")}
              />
            </div>
          )}
        </Kartu>
      </div>

      <RingkasanPesan baris={baris}>
        <div className="grid gap-2">
          <Tombol type="submit">Lanjut ke konfirmasi</Tombol>
          <Tombol varian="garis" onClick={onKembali}>
            Kembali
          </Tombol>
        </div>
      </RingkasanPesan>
    </form>
  );
}
