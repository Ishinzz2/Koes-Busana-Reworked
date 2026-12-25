import type { Metadata } from "next";
import { FormMutasi } from "@/components/admin/form-mutasi";
import { TambahBahan, UbahBahan } from "@/components/admin/kelola-bahan";
import { Sel, Tabel } from "@/components/admin/tabel";
import { KepalaHalaman } from "@/components/ui/halaman";
import { JudulKartu, Kartu } from "@/components/ui/kartu";
import { Lencana } from "@/components/ui/lencana";
import { ambilInventaris, menipis, type Mutasi } from "@/lib/admin-data";
import { labelMutasi } from "@/lib/admin-labels";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { wajibAdmin } from "@/lib/guard";

export const metadata: Metadata = { title: "Stok bahan" };

const angka = (n: number) => n.toLocaleString("id-ID");

/** Pemakaian disimpan sebagai angka positif; koreksi sebagai selisih bertanda. */
function bertanda({ jenis, jumlah }: Mutasi) {
  const nilai = jenis === "pemakaian" ? -Math.abs(jumlah) : jumlah;
  return `${nilai > 0 ? "+" : ""}${angka(nilai)}`;
}

export default async function InventarisAdmin() {
  await wajibAdmin();
  const { bahan, mutasi } = await ambilInventaris();
  return (
    <>
      <KepalaHalaman judul="Stok bahan">
        Pantau stok bahan dan catat setiap perubahan. Bahan untuk pesanan dikurangi otomatis saat kain
        dipotong.
      </KepalaHalaman>
      <div className="grid items-start gap-5 lg:grid-cols-[22rem_1fr]">
        <Kartu>
          <JudulKartu>Catat mutasi stok</JudulKartu>
          {bahan.length > 0 ? (
            <FormMutasi bahan={bahan} />
          ) : (
            <p className="text-sm text-muted">
              Belum ada bahan. Tambahkan lewat tombol &ldquo;Tambah bahan&rdquo;.
            </p>
          )}
        </Kartu>
        <div className="grid min-w-0 gap-5">
          <Kartu>
            <JudulKartu aksi={<TambahBahan />}>Daftar bahan</JudulKartu>
            <Tabel kepala={["Bahan", "Stok", "Batas minimum", "Harga beli", "Nilai stok", "Keadaan", ""]}>
              {bahan.map((b) => (
                <tr key={b._id}>
                  <Sel>
                    <span className="font-semibold">{b.nama}</span>
                    <span className="block text-muted">{b.warna}</span>
                  </Sel>
                  <Sel className="font-semibold">
                    {angka(b.stokSaatIni)} {b.satuan}
                  </Sel>
                  <Sel>
                    {angka(b.batasMinimum)} {b.satuan}
                  </Sel>
                  <Sel>
                    {b.hargaPerSatuan > 0 ? (
                      `${formatRupiah(b.hargaPerSatuan)}/${b.satuan}`
                    ) : (
                      <span className="text-clay-deep">Belum diisi</span>
                    )}
                  </Sel>
                  <Sel>{formatRupiah(Math.round(b.stokSaatIni * b.hargaPerSatuan))}</Sel>
                  <Sel>
                    <Lencana nada={menipis(b) ? "bata" : "sage"}>{menipis(b) ? "Menipis" : "Cukup"}</Lencana>
                  </Sel>
                  <Sel>
                    <UbahBahan bahan={b} />
                  </Sel>
                </tr>
              ))}
            </Tabel>
          </Kartu>
          <Kartu>
            <JudulKartu>Riwayat mutasi</JudulKartu>
            {mutasi.length === 0 ? (
              <p className="text-sm text-muted">Belum ada mutasi.</p>
            ) : (
              <Tabel kepala={["Bahan", "Jenis", "Jumlah", "Tanggal", "Catatan"]}>
                {mutasi.map((m) => (
                  <tr key={m._id}>
                    <Sel>{m.bahan?.nama ?? "-"}</Sel>
                    <Sel>{labelMutasi[m.jenis]}</Sel>
                    <Sel className="font-semibold">
                      {bertanda(m)} {m.bahan?.satuan}
                    </Sel>
                    <Sel>{formatTanggal(m.createdAt)}</Sel>
                    <Sel className="text-muted">{m.catatan ?? "-"}</Sel>
                  </tr>
                ))}
              </Tabel>
            )}
          </Kartu>
        </div>
      </div>
    </>
  );
}
