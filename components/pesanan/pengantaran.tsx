"use client";

import { IsianAlamat } from "@/components/akun/isian-alamat";
import { Isian } from "@/components/ui/isian";
import { PilihanKartu } from "@/components/ui/pilihan-kartu";
import { formatAlamat, type GalatAlamat } from "@/lib/alamat";
import { usePengaturan } from "@/components/situs/pengaturan";
import type { Alamat } from "@/lib/tipe";
import { pakaiAlamatAkun, sumberTagihan, type Draf, type SumberTagihan } from "./draf";

export type Pemesan = { nama: string; noWhatsapp: string; alamat: Alamat | null };

type Props = {
  draf: Draf;
  ubah: (ubahan: Partial<Draf>) => void;
  pemesan: Pemesan;
};

const kelasJudul = "mb-3 font-serif text-2xl font-semibold text-ink";

/** Penerima dan alamat kirim: dari akun, atau diisi khusus untuk pesanan ini. */
export function BagianPengantaran({
  draf,
  ubah,
  pemesan,
  galat,
  bolehSimpanAlamat = true,
}: Props & {
  galat: { nama?: string; noWhatsapp?: string; alamat?: GalatAlamat };
  bolehSimpanAlamat?: boolean;
}) {
  const { toko } = usePengaturan();
  const dariAkun = pakaiAlamatAkun(draf, pemesan.alamat);
  return (
    <section aria-labelledby="judul-pengantaran">
      <h2 id="judul-pengantaran" className={kelasJudul}>
        Pengantaran
      </h2>
      <div className="grid gap-6">
        <div className="grid gap-4">
          <p aria-hidden className="text-sm font-semibold">
            Nama penerima
          </p>
          <PilihanKartu
            label="Nama penerima"
            nilai={draf.namaLain ? "lain" : "akun"}
            onUbah={(v) => ubah({ namaLain: v === "lain" })}
            pilihan={[
              { nilai: "akun", judul: "Nama di akun", teks: pemesan.nama },
              { nilai: "lain", judul: "Nama lain", teks: "Misalnya untuk hadiah atau keluarga." },
            ]}
          />
          {draf.namaLain && (
            <Isian
              label="Nama lengkap penerima"
              maxLength={80}
              value={draf.namaPenerima}
              galat={galat.nama}
              onChange={(e) => ubah({ namaPenerima: e.target.value })}
            />
          )}
          <Isian
            label="Nomor WhatsApp"
            type="tel"
            autoComplete="tel"
            maxLength={20}
            placeholder="0812 3456 7890"
            bantuan="Dipakai untuk konfirmasi ukuran dan kabar jahitan."
            value={draf.noWhatsapp}
            galat={galat.noWhatsapp}
            onChange={(e) => ubah({ noWhatsapp: e.target.value })}
          />
        </div>

        {draf.pengambilan === "kirim" ? (
          <div className="grid gap-4">
            <p aria-hidden className="text-sm font-semibold">
              Alamat pengiriman
            </p>
            {pemesan.alamat && (
              <PilihanKartu
                label="Alamat pengiriman"
                nilai={dariAkun ? "akun" : "baru"}
                onUbah={(v) => ubah({ alamatBaru: v === "baru" })}
                pilihan={[
                  { nilai: "akun", judul: "Alamat di akun", teks: formatAlamat(pemesan.alamat) },
                  { nilai: "baru", judul: "Alamat baru", teks: "Isi alamat lain untuk pesanan ini." },
                ]}
              />
            )}
            {!dariAkun && (
              <>
                <IsianAlamat
                  nilai={draf.alamatKirim}
                  onUbah={(alamatKirim) => ubah({ alamatKirim })}
                  galat={galat.alamat}
                />
                {bolehSimpanAlamat && (
                  <label className="flex items-start gap-3 text-sm">
                    <input
                      type="checkbox"
                      checked={draf.simpanAlamat}
                      onChange={(e) => ubah({ simpanAlamat: e.target.checked })}
                      className="mt-0.5 size-5 shrink-0 accent-olive-deep"
                    />
                    {pemesan.alamat
                      ? "Ganti alamat di akun saya dengan alamat ini"
                      : "Simpan alamat ini ke akun saya untuk pesanan berikutnya"}
                  </label>
                )}
              </>
            )}
          </div>
        ) : (
          <p className="rounded-kartu bg-linen p-4 text-sm">
            <span className="font-semibold">Diambil di butik.</span> {toko.alamatLengkap}, {toko.jam}.
          </p>
        )}
      </div>
    </section>
  );
}

/** Alamat yang tercetak di invoice. Pilihannya mengikuti cara pengiriman. */
export function BagianPenagihan({ draf, ubah, pemesan, galat }: Props & { galat?: GalatAlamat }) {
  const kirim = draf.pengambilan === "kirim";
  const dariAkun = pakaiAlamatAkun(draf, pemesan.alamat);
  const pilihan: { nilai: SumberTagihan; judul: string; teks: string }[] = [
    kirim
      ? { nilai: "utama", judul: "Sama dengan alamat pengiriman", teks: "Tidak perlu diisi lagi." }
      : { nilai: "utama", judul: "Tanpa alamat", teks: "Invoice cukup memuat nama dan nomor WhatsApp." },
    ...(pemesan.alamat && !(kirim && dariAkun)
      ? [{ nilai: "akun" as const, judul: "Alamat di akun", teks: formatAlamat(pemesan.alamat) }]
      : []),
    { nilai: "lain", judul: "Alamat lain", teks: "Misalnya alamat kantor untuk penggantian biaya." },
  ];
  const nilai = sumberTagihan(draf, pemesan.alamat);
  return (
    <section aria-labelledby="judul-penagihan">
      <h2 id="judul-penagihan" className={kelasJudul}>
        Alamat penagihan
      </h2>
      <PilihanKartu
        label="Alamat penagihan"
        nilai={nilai}
        onUbah={(penagihan) => ubah({ penagihan })}
        pilihan={pilihan}
      />
      {nilai === "lain" && (
        <div className="mt-4">
          <IsianAlamat
            nilai={draf.alamatPenagihan}
            onUbah={(alamatPenagihan) => ubah({ alamatPenagihan })}
            galat={galat}
          />
        </div>
      )}
    </section>
  );
}
