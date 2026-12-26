import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { BannerDp } from "@/components/pesanan/banner-dp";
import { Penggaris } from "@/components/ui/halaman";
import { Baris, JudulKartu, Kartu } from "@/components/ui/kartu";
import { LencanaBayar, LencanaStatus, LencanaVerifikasi } from "@/components/ui/lencana";
import { TombolCetak } from "@/components/ui/tombol-cetak";
import { TombolTautan } from "@/components/ui/tombol";
import { labelJenisBayar, labelMetode, labelStatus } from "@/lib/admin-labels";
import { formatAlamat } from "@/lib/alamat";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { wajibMasuk } from "@/lib/guard";
import { ambilPesananSegar } from "@/lib/pesanan-baca";
import { harusDikembalikan } from "@/lib/pengembalian";
import { ambilPengaturan } from "@/lib/pengaturan-server";
import { formatNomorWa, siteName } from "@/lib/site";
import { dpTerpenuhi, sudahLunas } from "@/lib/tagihan";

export const metadata: Metadata = { title: "Invoice" };

const th = "eyebrow py-2 pr-4 text-left font-semibold";
const td = "py-2.5 pr-4 align-top";
const kanan = "pr-0! text-right";

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1 font-semibold">{children}</dd>
    </div>
  );
}

/** `nomor` adalah nomor pesanan. Bisa dibuka pemilik pesanan dan admin. */
export default async function HalamanInvoice({ params }: PageProps<"/invoice/[nomor]">) {
  const { nomor } = await params;
  const user = await wajibMasuk(`/invoice/${nomor}`);
  const admin = user.role === "admin";
  const p = await ambilPesananSegar(nomor);
  if (!p?.invoice || (!admin && p.userId !== user._id)) notFound();
  const { invoice } = p;
  const { toko, rekening, whatsapp, batasBayarMenit } = await ambilPengaturan();

  const batal = p.status === "dibatalkan";
  const kembali = harusDikembalikan(p.status, invoice);
  const lunas = sudahLunas(invoice.statusBayar);
  const dpMasuk = dpTerpenuhi(invoice.statusBayar);
  // Pesanan batal tidak lagi menagih apa pun.
  const sisa = batal ? 0 : Math.max(0, invoice.sisaTagihan);
  const subtotalKatalog = p.items.reduce((n, i) => n + i.hargaSatuan * i.jumlah, 0);
  const penyesuaian = subtotalKatalog > 0 ? p.totalHarga - subtotalKatalog : 0;
  const diterima = p.payments.filter((b) => b.statusVerifikasi === "valid");
  const lainnya = p.payments.filter((b) => b.statusVerifikasi !== "valid");
  const tagihanBerikut = lunas || batal
    ? null
    : dpMasuk
      ? { label: "Pelunasan", jumlah: sisa, kapan: "sebelum pesanan diambil atau dikirim" }
      : {
          label: `DP ${invoice.dpPersen}%`,
          jumlah: Math.max(0, invoice.jumlahDP - invoice.jumlahDibayar),
          kapan: "sebelum kain dipotong",
        };

  return (
    <div className="wadah py-6 md:py-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow">Invoice · {siteName}</p>
          <Penggaris className="my-3" />
          <h1 className="judul-1">{invoice.nomorInvoice}</h1>
          <div className="mt-3 flex flex-wrap gap-2">
            <LencanaBayar status={invoice.statusBayar} />
            <LencanaStatus status={p.status} />
          </div>
        </div>
        <div className="tanpa-cetak flex flex-wrap gap-3">
          <TombolCetak />
          <TombolTautan href={admin ? `/admin/pesanan/${p.nomorPesanan}` : `/pesanan-saya/${p.nomorPesanan}`}>
            {!admin && !lunas && !batal ? "Bayar tagihan" : "Buka pesanan"}
          </TombolTautan>
        </div>
      </header>

      <BannerDp pesanan={p} className="mb-5" />

      <Kartu className="mb-5">
        <dl className="grid gap-5 text-sm sm:grid-cols-3 lg:grid-cols-6">
          <Info label="Nomor pesanan">{p.nomorPesanan}</Info>
          <Info label="Tanggal pesan">{formatTanggal(p.tanggalPesan)}</Info>
          <Info label="Invoice terbit">{formatTanggal(invoice.createdAt ?? p.hargaDikonfirmasiAt)}</Info>
          <Info label="Terakhir diperbarui">
            {formatTanggal(invoice.updatedAt ?? invoice.createdAt) || "-"}
          </Info>
          <Info label="Target selesai">{formatTanggal(p.deadline) || "Belum ditetapkan"}</Info>
          <Info label="Status pesanan">{labelStatus[p.status] ?? p.status}</Info>
        </dl>
      </Kartu>

      <div className="mb-5 grid gap-5 md:grid-cols-2">
        <Kartu className="text-sm">
          <JudulKartu>Ditagihkan kepada</JudulKartu>
          <p className="font-semibold">{p.namaPemesan}</p>
          <p>WhatsApp {formatNomorWa(p.noWhatsapp)}</p>
          {p.email && <p>{p.email}</p>}
          {p.alamatPenagihan && <p className="mt-1">{formatAlamat(p.alamatPenagihan)}</p>}
          <p className="mt-3 border-t border-line pt-3">
            <span className="font-semibold">
              {p.pengambilan === "kirim" ? "Dikirim ke alamat" : "Diambil di butik"}
            </span>
            <br />
            {p.pengambilan === "kirim" && p.alamatKirim
              ? formatAlamat(p.alamatKirim)
              : toko.alamatLengkap}
          </p>
          {p.handover && (
            <p className="mt-2 text-muted">
              Diserahkan {formatTanggal(p.handover.tanggalSerah)}
              {p.handover.kurir && ` lewat ${p.handover.kurir}`}
              {p.handover.nomorResi && `, resi ${p.handover.nomorResi}`}
            </p>
          )}
        </Kartu>
        <Kartu className="text-sm">
          <JudulKartu>Diterbitkan oleh</JudulKartu>
          <p className="font-semibold">{siteName}</p>
          <p>{toko.alamatLengkap}</p>
          <p>{toko.jam}</p>
          {whatsapp && <p>WhatsApp {formatNomorWa(whatsapp)}</p>}
        </Kartu>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="grid min-w-0 gap-5">
          <Kartu>
            <JudulKartu>Rincian tagihan</JudulKartu>
            <div className="overflow-x-auto">
              <table className="w-full min-w-lg text-sm">
                <thead>
                  <tr className="border-b border-line">
                    <th className={th}>Produk</th>
                    <th className={th}>Ukuran</th>
                    <th className={`${th} text-right`}>Jumlah</th>
                    <th className={`${th} text-right`}>Harga katalog</th>
                    <th className={`${th} ${kanan}`}>Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {p.items.map((i) => (
                    <tr key={i._id}>
                      <td className={td}>
                        {i.namaProdukSnapshot}
                        {(i.kategoriSnapshot || i.warna) && (
                          <span className="block text-muted">
                            {[i.kategoriSnapshot, i.warna].filter(Boolean).join(" · ")}
                          </span>
                        )}
                      </td>
                      <td className={td}>{i.ukuran ?? "Custom"}</td>
                      <td className={`${td} text-right`}>{i.jumlah}</td>
                      <td className={`${td} text-right`}>
                        {i.hargaSatuan > 0 ? formatRupiah(i.hargaSatuan) : "Konsultasi"}
                      </td>
                      <td className={`${td} ${kanan}`}>
                        {i.hargaSatuan > 0 ? formatRupiah(i.hargaSatuan * i.jumlah) : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="mt-2 border-t border-line pt-3">
              {subtotalKatalog > 0 && (
                <Baris label="Subtotal harga katalog">{formatRupiah(subtotalKatalog)}</Baris>
              )}
              {penyesuaian !== 0 && (
                <Baris label={penyesuaian > 0 ? "Penyesuaian model dan bahan" : "Potongan harga"}>
                  {penyesuaian > 0 ? "+" : "−"}
                  {formatRupiah(Math.abs(penyesuaian))}
                </Baris>
              )}
              <Baris label="Harga busana (final)">{formatRupiah(p.totalHarga)}</Baris>
              {p.ongkir > 0 && <Baris label="Ongkos kirim">{formatRupiah(p.ongkir)}</Baris>}
              <Baris label="Total tagihan" besar>
                {formatRupiah(invoice.totalTagihan)}
              </Baris>
            </dl>
            {p.pengambilan === "kirim" && p.ongkir === 0 && (
              <p className="text-xs text-muted">Belum termasuk ongkos kirim.</p>
            )}
            {p.kesepakatanCustom && (
              <div className="mt-4 rounded-kartu bg-linen p-4 text-sm">
                <p className="font-semibold">Catatan dan kesepakatan</p>
                <p className="mt-1 whitespace-pre-line text-muted">{p.kesepakatanCustom}</p>
              </div>
            )}
          </Kartu>

          <Kartu>
            <JudulKartu>Pembayaran</JudulKartu>
            {p.payments.length === 0 ? (
              <p className="text-sm text-muted">Belum ada pembayaran.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-xl text-sm">
                  <thead>
                    <tr className="border-b border-line">
                      <th className={th}>Jenis</th>
                      <th className={th}>Cara bayar</th>
                      <th className={th}>Dibayar</th>
                      <th className={th}>Diverifikasi</th>
                      <th className={th}>Status</th>
                      <th className={`${th} ${kanan}`}>Jumlah</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {[...diterima, ...lainnya].map((b) => (
                      <tr key={b._id} className={b.statusVerifikasi === "valid" ? undefined : "text-muted"}>
                        <td className={td}>{labelJenisBayar[b.jenis]}</td>
                        <td className={td}>{labelMetode[b.metode]}</td>
                        <td className={td}>{formatTanggal(b.dibayarAt)}</td>
                        <td className={td}>{formatTanggal(b.diverifikasiAt) || "-"}</td>
                        <td className={td}>
                          <LencanaVerifikasi status={b.statusVerifikasi} />
                          {b.alasanTolak && <span className="mt-1 block text-xs">{b.alasanTolak}</span>}
                        </td>
                        <td className={`${td} ${kanan} font-semibold`}>{formatRupiah(b.jumlah)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-3 text-xs text-muted">
              Hanya pembayaran berstatus Diterima yang dihitung sebagai sudah dibayar.
            </p>
          </Kartu>
        </div>

        <div className="grid gap-5">
          <Kartu>
            <JudulKartu aksi={<LencanaBayar status={invoice.statusBayar} />}>Ringkasan</JudulKartu>
            <dl>
              <Baris label="Total tagihan">{formatRupiah(invoice.totalTagihan)}</Baris>
              <Baris label={`DP minimum ${invoice.dpPersen}%`}>{formatRupiah(invoice.jumlahDP)}</Baris>
              <Baris label={`Sudah dibayar (${diterima.length}×)`}>
                {formatRupiah(invoice.jumlahDibayar)}
              </Baris>
              {invoice.jumlahDikembalikan > 0 && (
                <Baris label="Sudah dikembalikan">{formatRupiah(invoice.jumlahDikembalikan)}</Baris>
              )}
              <Baris label="Sisa tagihan" besar>
                {formatRupiah(sisa)}
              </Baris>
            </dl>
            {kembali > 0 && (
              <p className="mt-3 text-sm text-clay-deep">
                {batal ? "Dana" : "Kelebihan bayar"} {formatRupiah(kembali)} akan dikembalikan.
              </p>
            )}
            {tagihanBerikut && (
              <p className="mt-4 rounded-kartu bg-linen p-3 text-sm">
                <span className="font-semibold">
                  Tagihan berikutnya: {tagihanBerikut.label} {formatRupiah(tagihanBerikut.jumlah)}
                </span>
                <br />
                Dibayar {tagihanBerikut.kapan}.
              </p>
            )}
          </Kartu>
          {!lunas && !batal && (
            <Kartu className="text-sm">
              <JudulKartu>Cara membayar</JudulKartu>
              <ul className="grid gap-2">
                <li>
                  QRIS atau GoPay dari halaman pesanan, terverifikasi otomatis. Selesaikan dalam{" "}
                  {batasBayarMenit} menit setelah dimulai.
                </li>
                {rekening && (
                  <li>
                    Transfer ke {rekening.bank} {rekening.nomor} a.n. {rekening.atasNama}
                    {rekening.contoh && " (rekening contoh)"}, lalu unggah bukti di halaman pesanan.
                  </li>
                )}
                <li>Tunai langsung di butik pada jam layanan.</li>
              </ul>
            </Kartu>
          )}
          <Kartu className="text-sm">
            <JudulKartu>Ketentuan</JudulKartu>
            <ul className="grid list-disc gap-1.5 pl-4 text-muted">
              <li>Produksi dimulai setelah DP minimum {invoice.dpPersen}% diterima.</li>
              <li>Tagihan dilunasi sebelum pesanan diambil atau dikirim.</li>
              <li>Simpan invoice ini sebagai bukti transaksi.</li>
            </ul>
          </Kartu>
        </div>
      </div>
    </div>
  );
}
