"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EditorUkuran, barisUkuran, dariProfil, galatUkuran, keUkuran, NAMA_UKURAN } from "@/components/pesanan/ukuran-badan";
import { Dialog } from "@/components/ui/dialog";
import { Kosong, Pesan } from "@/components/ui/halaman";
import { Area, Isian, Pilihan } from "@/components/ui/isian";
import { Baris, Kartu } from "@/components/ui/kartu";
import { Tombol } from "@/components/ui/tombol";
import { labelHubungan } from "@/lib/admin-labels";
import { formatTanggal } from "@/lib/format";
import { kirim, useAksi } from "@/lib/klien";
import type { ProfilUkuran } from "@/lib/profil-ukuran";

export function DaftarProfilUkuran({ profil }: { profil: ProfilUkuran[] }) {
  const router = useRouter();
  const { memuat, galat, jalankan } = useAksi();
  // null: tertutup, "baru": profil baru, selain itu: profil yang diubah.
  const [buka, setBuka] = useState<ProfilUkuran | "baru" | null>(null);
  const tambah = <Tombol onClick={() => setBuka("baru")}>Tambah profil</Tombol>;

  return (
    <>
      {galat && (
        <Pesan nada="galat" className="mb-5">
          {galat}
        </Pesan>
      )}
      {profil.length === 0 ? (
        <Kosong judul="Belum ada profil ukuran" aksi={tambah}>
          Simpan ukuran untuk diri sendiri, anak, atau pasangan. Saat memesan, tinggal pilih.
        </Kosong>
      ) : (
        <>
          <ul className="grid gap-5 lg:grid-cols-2">
            {profil.map((p) => (
              <li key={p._id}>
                <Kartu className="flex h-full flex-col">
                  <h2 className="judul-3">{p.namaPemakai}</h2>
                  <p className="text-sm text-muted">
                    {labelHubungan[p.hubungan]} · diperbarui {formatTanggal(p.diperbarui)}
                  </p>
                  <dl className="mt-4 grid gap-x-8 border-t border-line pt-3 sm:grid-cols-2">
                    {p.ukuran.map((u) => (
                      <Baris key={u.namaUkuran} label={u.namaUkuran}>
                        {u.nilai.toLocaleString("id-ID")} {u.satuan}
                      </Baris>
                    ))}
                  </dl>
                  {p.catatan && <p className="mt-3 text-sm text-muted">Catatan: {p.catatan}</p>}
                  <div className="mt-auto flex gap-2 pt-5">
                    <Tombol
                      varian="garis"
                      onClick={() => setBuka(p)}
                      aria-label={`Ubah ukuran ${p.namaPemakai}`}
                    >
                      Ubah
                    </Tombol>
                    <Tombol
                      varian="polos"
                      disabled={memuat}
                      aria-label={`Hapus ukuran ${p.namaPemakai}`}
                      onClick={() =>
                        jalankan(async () => {
                          if (!window.confirm(`Hapus profil ukuran ${p.namaPemakai}?`)) return;
                          await kirim(`/api/profil-ukuran/${p._id}`, undefined, "DELETE");
                          router.refresh();
                        })
                      }
                    >
                      Hapus
                    </Tombol>
                  </div>
                </Kartu>
              </li>
            ))}
          </ul>
          <div className="mt-6">{tambah}</div>
        </>
      )}
      <Dialog
        buka={buka !== null}
        onTutup={() => setBuka(null)}
        judul={buka === "baru" ? "Tambah profil" : "Ubah profil"}
      >
        {buka && (
          <FormProfil
            awal={buka === "baru" ? null : buka}
            onSelesai={() => {
              setBuka(null);
              router.refresh();
            }}
          />
        )}
      </Dialog>
    </>
  );
}

function FormProfil({ awal, onSelesai }: { awal: ProfilUkuran | null; onSelesai: () => void }) {
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const [namaPemakai, setNama] = useState(awal?.namaPemakai ?? "");
  const [hubungan, setHubungan] = useState(awal?.hubungan ?? "sendiri");
  const [catatan, setCatatan] = useState(awal?.catatan ?? "");
  const [baris, setBaris] = useState(() =>
    awal ? dariProfil(awal.ukuran) : NAMA_UKURAN.slice(0, 4).map((n) => barisUkuran(n))
  );

  return (
    <form
      className="grid gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const ukuran = keUkuran(baris);
        const salah =
          galatUkuran(baris) ?? (ukuran.length === 0 ? "Isi minimal satu ukuran badan." : null);
        if (salah) {
          setGalat(salah);
          return;
        }
        const beres = await jalankan(() =>
          kirim(
            awal ? `/api/profil-ukuran/${awal._id}` : "/api/profil-ukuran",
            { namaPemakai, hubungan, catatan, ukuran },
            awal ? "PUT" : "POST"
          )
        );
        if (beres) onSelesai();
      }}
    >
      <Isian
        label="Nama pemakai"
        placeholder="Misalnya Budi atau Anak pertama"
        required
        minLength={2}
        maxLength={80}
        value={namaPemakai}
        onChange={(e) => setNama(e.target.value)}
      />
      <Pilihan
        label="Hubungan dengan pemesan"
        value={hubungan}
        onChange={(e) => setHubungan(e.target.value)}
      >
        {Object.entries(labelHubungan).map(([nilai, label]) => (
          <option key={nilai} value={nilai}>
            {label}
          </option>
        ))}
      </Pilihan>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Ukuran badan</legend>
        <EditorUkuran baris={baris} onUbah={setBaris} />
      </fieldset>
      <Area
        label="Catatan (opsional)"
        placeholder="Misalnya agak longgar di lengan"
        rows={2}
        maxLength={500}
        value={catatan}
        onChange={(e) => setCatatan(e.target.value)}
      />
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      <Tombol type="submit" memuat={memuat}>
        Simpan profil
      </Tombol>
    </form>
  );
}
