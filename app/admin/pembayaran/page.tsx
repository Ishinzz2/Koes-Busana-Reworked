import type { Metadata } from "next";
import Link from "next/link";
import { Sel, Tabel } from "@/components/admin/tabel";
import { VerifikasiBukti } from "@/components/admin/verifikasi-bukti";
import { KepalaHalaman } from "@/components/ui/halaman";
import { JudulKartu, Kartu } from "@/components/ui/kartu";
import { LencanaVerifikasi } from "@/components/ui/lencana";
import { TombolLuar } from "@/components/ui/tombol";
import { ambilDaftarPembayaran, type BarisPembayaran } from "@/lib/admin-data";
import { labelJenisBayar, labelMetode } from "@/lib/admin-labels";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { wajibAdmin } from "@/lib/guard";
import { sapuPembayaranKedaluwarsa } from "@/lib/payments";

export const metadata: Metadata = { title: "Pembayaran" };

/** Nama akun, ditambah nama penerima bila pesanannya untuk orang lain. */
function NamaPelanggan({ p }: { p: BarisPembayaran }) {
  const nama = p.namaAkun ?? p.namaPemesan;
  return (
    <>
      {nama}
      {nama !== p.namaPemesan && <span className="text-muted"> (penerima {p.namaPemesan})</span>}
    </>
  );
}

export default async function PembayaranAdmin() {
  await wajibAdmin();
  await sapuPembayaranKedaluwarsa();
  const semua = await ambilDaftarPembayaran();
  const menunggu = semua.filter((p) => p.statusVerifikasi === "pending" && p.metode === "transfer");
  const riwayat = semua.filter((p) => !menunggu.includes(p));

  return (
    <>
      <KepalaHalaman judul="Pembayaran">
        Cocokkan bukti transfer dengan mutasi rekening sebelum menerimanya. QRIS dan GoPay diverifikasi
        otomatis.
      </KepalaHalaman>
      <div className="grid gap-5">
        <Kartu>
          <JudulKartu>Bukti transfer menunggu ({menunggu.length})</JudulKartu>
          {menunggu.length === 0 ? (
            <p className="text-sm text-muted">Semua bukti sudah diperiksa.</p>
          ) : (
            <ul className="divide-y divide-line">
              {menunggu.map((p) => (
                <li
                  key={p._id}
                  className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <div className="text-sm">
                    <Link href={`/admin/pesanan/${p.nomorPesanan}`} className="font-semibold underline">
                      {p.nomorPesanan}
                    </Link>{" "}
                    · <NamaPelanggan p={p} />
                    <p className="mt-1 font-serif text-xl font-semibold">{formatRupiah(p.jumlah)}</p>
                    <p className="text-muted">
                      {labelJenisBayar[p.jenis]} · {formatTanggal(p.dibayarAt)}
                    </p>
                    {p.catatanPelanggan && <p className="text-muted">Catatan: {p.catatanPelanggan}</p>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <TombolLuar href={`/api/pembayaran/${p._id}/bukti`} varian="polos">
                      Lihat bukti
                    </TombolLuar>
                    <VerifikasiBukti paymentId={p._id} nomor={p.nomorPesanan} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Kartu>
        <Kartu>
          <JudulKartu>Riwayat pembayaran</JudulKartu>
          {riwayat.length === 0 ? (
            <p className="text-sm text-muted">Belum ada riwayat.</p>
          ) : (
            <Tabel kepala={["Nomor", "Pelanggan", "Jenis", "Cara bayar", "Jumlah", "Tanggal", "Status"]}>
              {riwayat.map((p) => (
                <tr key={p._id}>
                  <Sel>
                    <Link href={`/admin/pesanan/${p.nomorPesanan}`} className="font-semibold underline">
                      {p.nomorPesanan}
                    </Link>
                  </Sel>
                  <Sel>
                    <NamaPelanggan p={p} />
                  </Sel>
                  <Sel>{labelJenisBayar[p.jenis]}</Sel>
                  <Sel>{labelMetode[p.metode]}</Sel>
                  <Sel className="font-semibold">{formatRupiah(p.jumlah)}</Sel>
                  <Sel>{formatTanggal(p.dibayarAt)}</Sel>
                  <Sel>
                    <LencanaVerifikasi status={p.statusVerifikasi} />
                  </Sel>
                </tr>
              ))}
            </Tabel>
          )}
        </Kartu>
      </div>
    </>
  );
}
