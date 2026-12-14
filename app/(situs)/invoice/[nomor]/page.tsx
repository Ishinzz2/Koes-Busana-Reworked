import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Penggaris } from "@/components/ui/halaman";
import { Baris, JudulKartu, Kartu } from "@/components/ui/kartu";
import { LencanaBayar } from "@/components/ui/lencana";
import { TombolCetak } from "@/components/ui/tombol-cetak";
import { TombolTautan } from "@/components/ui/tombol";
import { labelJenisBayar, labelMetode, labelVerifikasi } from "@/lib/admin-labels";
import { formatNomorWa, rekening, toko, whatsappNumber } from "@/lib/site";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { wajibMasuk } from "@/lib/guard";
import { ambilPesananByNomor } from "@/lib/pesanan-baca";
import { DP_PERSEN, sudahLunas } from "@/lib/tagihan";

export const metadata: Metadata = { title: "Invoice" };

/** `nomor` adalah nomor pesanan. Bisa dibuka pemilik pesanan dan admin. */
export default async function HalamanInvoice({ params }: PageProps<"/invoice/[nomor]">) {
  const { nomor } = await params;
  const user = await wajibMasuk(`/invoice/${nomor}`);
  const admin = user.role === "admin";
  const p = await ambilPesananByNomor(nomor);
  if (!p?.invoice || (!admin && p.userId !== user._id)) notFound();
  const { invoice } = p;
  const th = "eyebrow py-2 pr-4 text-left font-semibold";
  const td = "py-2.5 pr-4";

  return (
    <div className="wadah py-6 md:py-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow">Invoice · Koes Busana</p>
          <Penggaris className="my-3" />
          <h1 className="judul-1">{invoice.nomorInvoice}</h1>
          <p className="mt-2 text-muted">
            Tagihan untuk pesanan {p.nomorPesanan} · {p.namaPemesan}
          </p>
        </div>
        <div className="tanpa-cetak flex flex-wrap gap-3">
          <TombolCetak />
          <TombolTautan
            href={admin ? `/admin/pesanan/${p.nomorPesanan}` : `/pesanan-saya/${p.nomorPesanan}`}
          >
            {!admin && !sudahLunas(invoice.statusBayar) ? "Bayar tagihan" : "Buka pesanan"}
          </TombolTautan>
        </div>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="grid min-w-0 gap-5">
          <Kartu>
            <JudulKartu>Rincian tagihan</JudulKartu>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th className={th}>Produk</th>
                  <th className={th}>Ukuran</th>
                  <th className={`${th} pr-0! text-right`}>Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {p.items.map((i) => (
                  <tr key={i._id}>
                    <td className={td}>{i.namaProdukSnapshot}</td>
                    <td className={td}>{i.ukuran ?? "-"}</td>
                    <td className={`${td} pr-0! text-right`}>{i.jumlah} potong</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="mt-2 border-t border-line pt-3">
              <Baris label="Harga busana">{formatRupiah(p.totalHarga)}</Baris>
              <Baris label="Ongkos kirim">
                {p.pengambilan === "ambil" ? "Ambil di tempat" : formatRupiah(p.ongkir)}
              </Baris>
              <Baris label="Total tagihan" besar>
                {formatRupiah(invoice.totalTagihan)}
              </Baris>
            </dl>
          </Kartu>

          <Kartu>
            <JudulKartu>Riwayat pembayaran</JudulKartu>
            {p.payments.length === 0 ? (
              <p className="text-sm text-muted">Belum ada pembayaran.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-lg text-sm">
                  <thead>
                    <tr className="border-b border-line">
                      <th className={th}>Jenis</th>
                      <th className={th}>Cara bayar</th>
                      <th className={th}>Tanggal</th>
                      <th className={th}>Status</th>
                      <th className={`${th} pr-0! text-right`}>Jumlah</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {p.payments.map((b) => (
                      <tr key={b._id}>
                        <td className={td}>{labelJenisBayar[b.jenis]}</td>
                        <td className={td}>{labelMetode[b.metode]}</td>
                        <td className={td}>{formatTanggal(b.dibayarAt)}</td>
                        <td className={td}>{labelVerifikasi[b.statusVerifikasi]}</td>
                        <td className={`${td} pr-0! text-right font-semibold`}>
                          {formatRupiah(b.jumlah)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Kartu>
        </div>

        <div className="grid gap-5">
          <Kartu>
            <JudulKartu aksi={<LencanaBayar status={invoice.statusBayar} />}>Ringkasan</JudulKartu>
            <dl>
              <Baris label="Total tagihan">{formatRupiah(invoice.totalTagihan)}</Baris>
              <Baris label={`DP ${DP_PERSEN}%`}>{formatRupiah(invoice.jumlahDP)}</Baris>
              <Baris label="Sudah dibayar">{formatRupiah(invoice.jumlahDibayar)}</Baris>
              <Baris label="Sisa" besar>
                {formatRupiah(Math.max(0, invoice.sisaTagihan))}
              </Baris>
            </dl>
          </Kartu>
          <Kartu className="text-sm">
            <JudulKartu>Koes Busana</JudulKartu>
            <p>{toko.alamatLengkap}</p>
            <p>{toko.jam}</p>
            {whatsappNumber && <p>WhatsApp {formatNomorWa(whatsappNumber)}</p>}
            {rekening && !sudahLunas(invoice.statusBayar) && (
              <p className="mt-3 border-t border-line pt-3">
                Transfer ke {rekening.bank} {rekening.nomor} a.n. {rekening.atasNama}
                {rekening.contoh && " (rekening contoh)"}
              </p>
            )}
          </Kartu>
        </div>
      </div>
    </div>
  );
}
