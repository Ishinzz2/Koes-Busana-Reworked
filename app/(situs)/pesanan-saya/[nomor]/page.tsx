import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BannerDp } from "@/components/pesanan/banner-dp";
import { AlurProduksi } from "@/components/pesanan/alur-produksi";
import { DaftarItem } from "@/components/pesanan/baris-item";
import { DaftarUkuran } from "@/components/pesanan/daftar-ukuran";
import { DetailDesain } from "@/components/pesanan/detail-desain";
import { FormRevisi } from "@/components/pesanan/form-revisi";
import { LampiranRevisi } from "@/components/pesanan/lampiran-revisi";
import { DaftarPengembalian } from "@/components/pesanan/daftar-pengembalian";
import { harusDikembalikan } from "@/lib/pengembalian";
import { PanelBayar } from "@/components/pesanan/panel-bayar";
import { TombolWa } from "@/components/situs/tautan-wa";
import { Pesan, Remah } from "@/components/ui/halaman";
import { Baris, JudulKartu, Kartu } from "@/components/ui/kartu";
import { LencanaBayar, LencanaRevisi, LencanaStatus } from "@/components/ui/lencana";
import { TombolTautan } from "@/components/ui/tombol";
import { formatAlamat } from "@/lib/alamat";
import { menungguDitangani } from "@/lib/batas-tangani";
import { formatRupiah, formatTanggal, formatWaktu } from "@/lib/format";
import { petaFoto } from "@/lib/foto";
import { wajibMasuk } from "@/lib/guard";
import { bayarOnlineAktif, simulasiBayar } from "@/lib/midtrans";
import { bolehRevisi } from "@/lib/order-status";
import { ambilPesananSegar } from "@/lib/pesanan-baca";
import { ambilPengaturan } from "@/lib/pengaturan-server";
import { sudahLunas } from "@/lib/tagihan";

export async function generateMetadata({
  params,
}: PageProps<"/pesanan-saya/[nomor]">): Promise<Metadata> {
  return { title: `Pesanan ${(await params).nomor}` };
}

export default async function HalamanDetailPesanan({
  params,
  searchParams,
}: PageProps<"/pesanan-saya/[nomor]">) {
  const { nomor } = await params;
  const user = await wajibMasuk(`/pesanan-saya/${nomor}`);
  const p = await ambilPesananSegar(nomor);
  if (!p || p.userId !== user._id) notFound();

  const foto = await petaFoto(p.items.map((i) => i.slugSnapshot));
  const batal = p.status === "dibatalkan";
  const { invoice } = p;
  const { toko } = await ambilPengaturan();
  const kembali = harusDikembalikan(p.status, invoice);

  return (
    <div className="wadah py-6 md:py-12">
      <Remah
        jejak={[
          { label: "Akun", href: "/akun" },
          { label: "Pesanan saya", href: "/pesanan-saya" },
          { label: p.nomorPesanan },
        ]}
      />
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="judul-1">{p.nomorPesanan}</h1>
          <p className="mt-1 text-sm text-muted">
            Dipesan {formatTanggal(p.tanggalPesan)}
            {p.deadline && ` · target ${formatTanggal(p.deadline)}`}
          </p>
        </div>
        <div className="flex gap-2">
          <LencanaStatus status={p.status} />
          {!batal && <LencanaBayar status={p.statusPembayaran} />}
        </div>
      </header>

      <BannerDp pesanan={p} tautanBayar="#bayar" className="mb-8" />

      {(await searchParams).baru === "1" && !batal && p.statusPembayaran !== "dp_terbayar" && (
        <Pesan nada="sukses" judul="Pesanan tersimpan" className="mb-8">
          {sudahLunas(p.statusPembayaran)
            ? "Terima kasih. Pembayaranmu sudah lunas."
            : invoice
              ? "Terima kasih. Lanjutkan pembayarannya di bawah agar jahitan bisa dimulai."
              : "Terima kasih. Kami menetapkan harga dulu, lalu mengabarimu lewat email."}
        </Pesan>
      )}

      {batal ? (
        <Pesan nada="galat" judul="Pesanan dibatalkan" className="mb-8">
          {p.statusHistory.at(-1)?.catatan ?? "Hubungi kami bila kamu punya pertanyaan."}
          {kembali > 0 && (
            <span className="mt-1 block font-semibold">
              Dana yang akan dikembalikan: {formatRupiah(kembali)}. Hubungi kami untuk memberi tahu rekening
              tujuannya.
            </span>
          )}
        </Pesan>
      ) : (
        <div className="mb-8">
          <AlurProduksi status={p.status} />
          {menungguDitangani(p) && (
            <p className="mt-4 text-sm text-muted">
              Menunggu ditangani toko, paling lambat {formatWaktu(p.batasTanganiAt)}. Lewat dari itu pesanan
              dibatalkan otomatis.
            </p>
          )}
        </div>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_24rem]">
        <div className="grid gap-5">
          {!batal && (
            <Kartu id="bayar">
              <JudulKartu>Pembayaran</JudulKartu>
              {!invoice ? (
                <Pesan judul="Kami sedang menetapkan harga">
                  Setelah bahan dan detail model diperiksa, total tagihan tampil di sini dan dikabarkan
                  lewat email. Belum ada yang perlu dibayar.
                </Pesan>
              ) : (
                <>
                  <dl className="mb-5">
                    <Baris label={`DP ${invoice.dpPersen}%`}>{formatRupiah(invoice.jumlahDP)}</Baris>
                    <Baris label="Sudah dibayar">{formatRupiah(invoice.jumlahDibayar)}</Baris>
                    <Baris label="Sisa tagihan" besar>
                      {formatRupiah(Math.max(0, invoice.sisaTagihan))}
                    </Baris>
                  </dl>
                  {sudahLunas(invoice.statusBayar) ? (
                    <Pesan nada="sukses" judul="Pesanan ini sudah lunas">
                      Terima kasih. Tidak ada lagi yang perlu dibayar.
                    </Pesan>
                  ) : (
                    <>
                      {p.desain && invoice.jumlahDibayar === 0 && (
                        <Pesan className="mb-5" judul={`Harga dari kami: ${formatRupiah(invoice.totalTagihan)}`}>
                          Membayar berarti kamu setuju dengan harga dan catatannya. Belum cocok? Ajukan perubahan
                          lewat tombol revisi di halaman ini, dan jangan membayar dulu.
                        </Pesan>
                      )}
                      <PanelBayar
                        orderId={p._id}
                        tagihan={invoice}
                        payments={p.payments}
                        online={bayarOnlineAktif}
                        simulasi={simulasiBayar}
                        rencana={p.rencanaBayar}
                      />
                    </>
                  )}
                  <TombolTautan
                    href={`/invoice/${p.nomorPesanan}`}
                    varian="polos"
                    className="mt-4 -ml-5"
                  >
                    Lihat invoice
                  </TombolTautan>
                </>
              )}
            </Kartu>
          )}

          {p.pengembalian.length > 0 && (
            <Kartu>
              <JudulKartu>Dana dikembalikan</JudulKartu>
              <DaftarPengembalian daftar={p.pengembalian} />
            </Kartu>
          )}

          {p.desain && (
            <Kartu>
              <JudulKartu>Desain custom</JudulKartu>
              <DetailDesain orderId={p._id} desain={p.desain} />
            </Kartu>
          )}

          <Kartu>
            <JudulKartu>Item pesanan</JudulKartu>
            <DaftarItem items={p.items} foto={foto} harga={!invoice} />
            <dl className="mt-4 border-t border-line pt-3">
              <Baris label={invoice ? "Harga busana" : "Perkiraan harga"}>
                {p.totalHarga > 0 ? formatRupiah(p.totalHarga) : "Menunggu kesepakatan"}
              </Baris>
              {p.ongkir > 0 && <Baris label="Ongkos kirim">{formatRupiah(p.ongkir)}</Baris>}
              {invoice && (
                <Baris label="Total pesanan" besar>
                  {formatRupiah(invoice.totalTagihan)}
                </Baris>
              )}
            </dl>
            {p.kesepakatanCustom && (
              <div className="mt-3 border-t border-line pt-4 text-sm">
                <p className="font-semibold">Catatan dan kesepakatan</p>
                <p className="mt-1 whitespace-pre-line text-muted">{p.kesepakatanCustom}</p>
              </div>
            )}
          </Kartu>

          <Kartu>
            <JudulKartu>Ukuran</JudulKartu>
            <DaftarUkuran pesanan={p} />
          </Kartu>
        </div>

        <div className="grid gap-5">
          <Kartu>
            <JudulKartu>{p.handover ? "Serah terima" : "Pengambilan"}</JudulKartu>
            <div className="text-sm">
              {p.handover ? (
                <>
                  <p className="font-semibold">
                    {p.handover.metode === "kirim"
                      ? `Dikirim lewat ${p.handover.kurir}`
                      : "Sudah diambil di toko"}
                  </p>
                  {p.handover.nomorResi && <p>Nomor resi: {p.handover.nomorResi}</p>}
                  <p className="text-muted">{formatTanggal(p.handover.tanggalSerah)}</p>
                </>
              ) : p.pengambilan === "kirim" && p.alamatKirim ? (
                <>
                  <p className="font-semibold">Kirim ke alamat</p>
                  <p className="text-muted">
                    {formatAlamat(p.alamatKirim)}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-semibold">Ambil di tempat</p>
                  <p className="text-muted">{toko.ringkas}</p>
                </>
              )}
            </div>
          </Kartu>

          <Kartu>
            <JudulKartu>Riwayat status</JudulKartu>
            <ol className="grid gap-3 text-sm">
              {p.statusHistory.toReversed().map((s) => (
                <li key={s._id}>
                  <div className="flex items-center justify-between gap-3">
                    <LencanaStatus status={s.status} />
                    <span className="text-right text-muted">
                      {s.otomatis ? `${formatWaktu(s.changedAt)} · Sistem` : formatTanggal(s.changedAt)}
                    </span>
                  </div>
                  {s.catatan && <p className="mt-1 text-muted">{s.catatan}</p>}
                </li>
              ))}
            </ol>
          </Kartu>

          {p.revisions.length > 0 && (
            <Kartu>
              <JudulKartu>Revisi</JudulKartu>
              <ul className="grid gap-4 text-sm">
                {p.revisions.map((r) => (
                  <li key={r._id}>
                    <div className="flex items-center justify-between gap-3">
                      <LencanaRevisi status={r.status} />
                      <span className="text-muted">{formatTanggal(r.createdAt)}</span>
                    </div>
                    <p className="mt-1 whitespace-pre-line">{r.deskripsi}</p>
                    <LampiranRevisi revisi={r} />
                  </li>
                ))}
              </ul>
            </Kartu>
          )}

          <div className="rounded-panel bg-linen p-5 text-sm md:p-6">
            <p className="font-semibold">Ada yang perlu diubah?</p>
            <p className="mt-1 mb-4 text-muted">
              {bolehRevisi(p.status)
                ? "Revisi bisa diajukan selama pesanan belum selesai."
                : "Pesanan ini sudah ditutup. Hubungi kami bila ada keluhan."}
            </p>
            <div className="flex flex-wrap gap-2">
              {bolehRevisi(p.status) && <FormRevisi orderId={p._id} nomorPesanan={p.nomorPesanan} />}
              {bolehRevisi(p.status) ? (
                <TombolWa
                  varian="polos"
                  pesan={`Halo Koes Busana, saya ingin mengajukan revisi untuk pesanan ${p.nomorPesanan}:\n`}
                >
                  Ajukan revisi via WhatsApp
                </TombolWa>
              ) : (
                <TombolWa
                  varian="polos"
                  pesan={`Halo Koes Busana, saya ingin bertanya tentang pesanan ${p.nomorPesanan}.`}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
