import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, PackageCheck } from "lucide-react";
import { CatatUkuran } from "@/components/admin/catat-ukuran";
import { CatatTunai, StatusRevisi } from "@/components/admin/aksi-pesanan";
import { FormTarget } from "@/components/admin/form-target";
import { FormPengembalian } from "@/components/admin/form-pengembalian";
import { DaftarPengembalian } from "@/components/pesanan/daftar-pengembalian";
import { penyimpananBuktiSiap } from "@/lib/berkas";
import { harusDikembalikan } from "@/lib/pengembalian";
import { FormHarga } from "@/components/admin/form-harga";
import { FormSerahTerima } from "@/components/admin/form-serah-terima";
import { FormStatus } from "@/components/admin/form-status";
import { VerifikasiBukti } from "@/components/admin/verifikasi-bukti";
import { LampiranRevisi } from "@/components/pesanan/lampiran-revisi";
import { DaftarUkuran } from "@/components/pesanan/daftar-ukuran";
import { DetailDesain } from "@/components/pesanan/detail-desain";
import { DaftarItem } from "@/components/pesanan/baris-item";
import { Pesan } from "@/components/ui/halaman";
import { Baris, JudulKartu, Kartu } from "@/components/ui/kartu";
import { Lencana, LencanaBayar, LencanaRevisi, LencanaStatus, LencanaVerifikasi } from "@/components/ui/lencana";
import { TombolLuar, TombolTautan } from "@/components/ui/tombol";
import { labelJenisBayar, labelMetode, labelStatus } from "@/lib/admin-labels";
import { formatAlamat } from "@/lib/alamat";
import { cn } from "@/lib/cn";
import { menungguDitangani } from "@/lib/batas-tangani";
import { formatRupiah, formatTanggal, formatWaktu } from "@/lib/format";
import { petaFoto } from "@/lib/foto";
import { wajibAdmin } from "@/lib/guard";
import { STATUS_PESANAN, bolehTransisi, butuhStok, statusTerminal } from "@/lib/order-status";
import { ambilPesananSegar } from "@/lib/pesanan-baca";
import { formatNomorWa, siteUrl } from "@/lib/site";
import { adaKonsultasi, dpTerpenuhi, pilihanBayar, sudahLunas } from "@/lib/tagihan";
import type { DetailPesanan } from "@/lib/tipe";
import { kelompokDari, titikKurang, titikWajib } from "@/lib/ukuran";

export async function generateMetadata({
  params,
}: PageProps<"/admin/pesanan/[nomor]">): Promise<Metadata> {
  return { title: (await params).nomor };
}

/** Pesan WhatsApp siap kirim sesuai keadaan pesanan. */
function pesanWa(p: DetailPesanan) {
  const tautan = `${siteUrl}/pesanan-saya/${p.nomorPesanan}`;
  const awal = `Halo ${p.namaPemesan}, ini Koes Busana. `;
  if (!p.invoice) return `${awal}Pesanan ${p.nomorPesanan} sudah kami terima dan sedang kami periksa.`;
  if (!dpTerpenuhi(p.invoice.statusBayar)) {
    return `${awal}Total pesanan ${p.nomorPesanan} adalah ${formatRupiah(p.invoice.totalTagihan)}. DP ${formatRupiah(p.invoice.jumlahDP)} bisa dibayar di ${tautan}`;
  }
  return `${awal}Status pesanan ${p.nomorPesanan}: ${labelStatus[p.status]}. Detailnya di ${tautan}`;
}

const labelRencana = { qris: "QRIS", transfer: "transfer bank", butik: "di butik" };

const nomorInternasional = (nomor: string) => nomor.replace(/\D/g, "").replace(/^0/, "62");

export default async function DetailPesananAdmin({ params }: PageProps<"/admin/pesanan/[nomor]">) {
  await wajibAdmin();
  const p = await ambilPesananSegar((await params).nomor);
  if (!p) notFound();

  const foto = await petaFoto(p.items.map((i) => i.slugSnapshot));
  const { invoice } = p;
  const kembalikan = harusDikembalikan(p.status, invoice);
  const final = statusTerminal(p.status);
  const menunggu = p.payments.filter((b) => b.statusVerifikasi === "pending");
  const bolehProduksi = dpTerpenuhi(p.statusPembayaran);
  // "selesai" lewat formulir serah terima, dan produksi menunggu DP.
  const pilihanStatus = STATUS_PESANAN.filter(
    (s) => s !== "selesai" && bolehTransisi(p.status, s) && (bolehProduksi || !butuhStok(s))
  );
  const konsultasi = adaKonsultasi(p.items.map((i) => i.hargaSatuan));
  // Sama dengan aturan server di tetapkanHarga.
  const hargaTerkunci = Boolean(invoice && (!konsultasi || invoice.jumlahDibayar > 0));
  const siapSerah = !p.handover && p.status === "siap" && sudahLunas(p.statusPembayaran);
  const ukuran = p.items[0]?.measurements ?? [];
  const kelompok = p.items.map((i) =>
    kelompokDari({ kelompokUkuran: i.kelompokUkuranSnapshot, jenis: i.namaProdukSnapshot })
  );
  const wajibUkur = titikWajib(kelompok);
  const belumDiukur =
    p.caraUkur !== "standar" && ukuran.length > 0 ? titikKurang(kelompok, ukuran) : [];

  return (
    <>
      <Link
        href="/admin/pesanan"
        className="mb-4 -ml-1 inline-flex min-h-11 items-center gap-1 text-sm text-muted hover:text-ink"
      >
        <ChevronLeft aria-hidden className="size-4" /> Kembali ke daftar pesanan
      </Link>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="judul-1">{p.nomorPesanan}</h1>
          <p className="mt-1 text-sm text-muted">
            Dibuat {formatTanggal(p.tanggalPesan)}
            {p.deadline && ` · target ${formatTanggal(p.deadline)}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LencanaStatus status={p.status} />
          <LencanaBayar status={p.statusPembayaran} />
          {!final && pilihanStatus.length > 0 && (
            <FormStatus key={p.status} orderId={p._id} pilihan={pilihanStatus} />
          )}
        </div>
      </header>

      {menungguDitangani(p) && (
        <Pesan nada="galat" className="mb-5" judul={`Tangani sebelum ${formatWaktu(p.batasTanganiAt)}`}>
          Simpan target selesai, tetapkan harga, periksa bukti bayar, catat ukuran, atau ubah status. Bila tidak ada
          tindakan, pesanan dibatalkan otomatis.
        </Pesan>
      )}
      {kembalikan > 0 && (
        <div className="mb-5 grid justify-items-start gap-3">
          <Pesan
            nada="galat"
            className="w-full"
            judul={`Kembalikan ${formatRupiah(kembalikan)} ke pelanggan`}
          >
            {p.status === "dibatalkan"
              ? "Pesanan dibatalkan setelah pelanggan membayar."
              : "Pelanggan membayar lebih dari tagihan."}{" "}
            Kirim uangnya lewat bank, tunai, atau dasbor Midtrans, lalu catat di sini.
          </Pesan>
          <FormPengembalian key={kembalikan} orderId={p._id} sisa={kembalikan} bolehFoto={penyimpananBuktiSiap} />
        </div>
      )}
      {!final && invoice && !bolehProduksi && (
        <Pesan className="mb-5" judul="Menunggu DP">
          Status produksi bisa dimajukan setelah DP {formatRupiah(invoice.jumlahDP)} diterima.
        </Pesan>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_24rem]">
        <div className="grid min-w-0 gap-5">
          {p.desain && (
            <Kartu>
              <JudulKartu>Desain custom</JudulKartu>
              <DetailDesain orderId={p._id} desain={p.desain} />
            </Kartu>
          )}
          {!final && (
            <Kartu>
              <JudulKartu>{hargaTerkunci ? "Target pengerjaan" : invoice ? "Harga dan target" : "Tetapkan harga konsultasi"}</JudulKartu>
              {hargaTerkunci ? (
                <>
                  <p className="mb-5 text-sm text-muted">
                    {konsultasi
                      ? "Pelanggan sudah membayar, jadi harga terkunci."
                      : "Harga mengikuti katalog saat pelanggan memesan, jadi tidak bisa diubah."}{" "}
                    Total {formatRupiah(invoice!.totalTagihan)}
                    {p.ongkir > 0 && `, termasuk ongkir ${formatRupiah(p.ongkir)}`}.
                  </p>
                  <FormTarget
                    orderId={p._id}
                    awal={{ deadline: p.deadline ?? "", kesepakatan: p.kesepakatanCustom ?? "" }}
                  />
                </>
              ) : menunggu.length > 0 ? (
                <p className="text-sm text-muted">
                  Harga dikunci selama ada pembayaran yang menunggu.
                </p>
              ) : (
                <FormHarga
                  key={p.hargaDikonfirmasiAt ?? "baru"}
                  orderId={p._id}
                  sudahAda={Boolean(invoice)}
                  awal={{
                    totalHarga: p.totalHarga,
                    deadline: p.deadline ?? "",
                    kesepakatan: p.kesepakatanCustom ?? "",
                  }}
                />
              )}
            </Kartu>
          )}

          <Kartu>
            <JudulKartu>Item pesanan</JudulKartu>
            <DaftarItem items={p.items} foto={foto} />
            {p.kesepakatanCustom && (
              <div className="mt-4 border-t border-line pt-4 text-sm">
                <p className="font-semibold">Catatan dan kesepakatan</p>
                <p className="mt-1 whitespace-pre-line text-muted">{p.kesepakatanCustom}</p>
              </div>
            )}
          </Kartu>

          <Kartu>
            <JudulKartu
              aksi={
                !final &&
                p.caraUkur !== "standar" && (
                  <CatatUkuran key={ukuran.map((u) => u._id).join()} orderId={p._id} awal={ukuran} wajib={wajibUkur} />
                )
              }
            >
              Ukuran
            </JudulKartu>
            <DaftarUkuran pesanan={p} />
            {!final && belumDiukur.length > 0 && (
              <p className="mt-4 text-sm text-clay-deep">Belum ada: {belumDiukur.join(", ")}.</p>
            )}
          </Kartu>

          {p.revisions.length > 0 && (
            <Kartu>
              <JudulKartu>Revisi</JudulKartu>
              <ul className="divide-y divide-line">
                {p.revisions.map((r) => (
                  <li
                    key={r._id}
                    className="flex flex-wrap items-center justify-between gap-4 py-4 text-sm first:pt-0 last:pb-0"
                  >
                    <div className="max-w-md">
                      <p className="font-semibold whitespace-pre-line">{r.deskripsi}</p>
                      <LampiranRevisi revisi={r} />
                      <p className="text-muted">Diajukan {formatTanggal(r.createdAt)}</p>
                    </div>
                    {final ? (
                      <LencanaRevisi status={r.status} />
                    ) : (
                      <StatusRevisi key={r.status} revisionId={r._id} status={r.status} />
                    )}
                  </li>
                ))}
              </ul>
            </Kartu>
          )}

          {/* Disorot karena serah terima menutup pesanan dan tidak bisa diulang. */}
          <Kartu
            aria-labelledby="judul-serah-terima"
            className={cn(
              "border-olive-deep/35 bg-sage shadow-[inset_4px_0_0_var(--color-olive-deep)]",
              siapSerah && "ring-2 ring-olive-deep/25"
            )}
          >
            <JudulKartu
              aksi={
                p.handover ? (
                  <Lencana nada="sage">Tercatat</Lencana>
                ) : siapSerah ? (
                  <Lencana nada="tua">Perlu dicatat</Lencana>
                ) : null
              }
            >
              <span id="judul-serah-terima" className="inline-flex items-center gap-2 text-olive-deep">
                <PackageCheck aria-hidden className="size-4" />
                Serah terima
              </span>
            </JudulKartu>
            {p.handover ? (
              <dl>
                <Baris label="Cara">
                  {p.handover.metode === "kirim" ? `Dikirim lewat ${p.handover.kurir}` : "Diambil di toko"}
                </Baris>
                {p.handover.nomorResi && <Baris label="Nomor resi">{p.handover.nomorResi}</Baris>}
                <Baris label="Tanggal">{formatTanggal(p.handover.tanggalSerah)}</Baris>
              </dl>
            ) : siapSerah ? (
              <FormSerahTerima orderId={p._id} awal={p.pengambilan} />
            ) : (
              <p className="text-sm text-muted">
                {final
                  ? "Tidak ada serah terima."
                  : "Terbuka setelah status “Siap diambil” dan tagihan lunas."}
              </p>
            )}
          </Kartu>
        </div>

        <div className="grid gap-5">
          <Kartu>
            <JudulKartu>Pelanggan</JudulKartu>
            <dl>
              <Baris label="Nama">{p.namaPemesan}</Baris>
              <Baris label="Email">{p.email ?? "-"}</Baris>
              <Baris label="WhatsApp">{formatNomorWa(p.noWhatsapp)}</Baris>
              <Baris label="Penerimaan">
                {p.alamatKirim ? formatAlamat(p.alamatKirim) : "Ambil di toko"}
              </Baris>
            </dl>
            {p.rencanaBayar && !sudahLunas(p.statusPembayaran) && (
              <p className="mt-3 text-sm text-muted">
                Rencana bayar: {labelRencana[p.rencanaBayar.metode]},{" "}
                {p.rencanaBayar.skema === "dp" ? "DP dulu" : "langsung lunas"}.
              </p>
            )}
            <TombolLuar
              href={`https://wa.me/${nomorInternasional(p.noWhatsapp)}?text=${encodeURIComponent(pesanWa(p))}`}
              varian="garis"
              className="mt-4 w-full"
            >
              Kabari lewat WhatsApp
            </TombolLuar>
          </Kartu>

          <Kartu>
            <JudulKartu>Pembayaran</JudulKartu>
            {invoice ? (
              <>
                <dl>
                  <Baris label="Total tagihan">{formatRupiah(invoice.totalTagihan)}</Baris>
                  <Baris label={`DP ${invoice.dpPersen}%`}>{formatRupiah(invoice.jumlahDP)}</Baris>
                  <Baris label="Sudah dibayar">{formatRupiah(invoice.jumlahDibayar)}</Baris>
                  <Baris label="Sisa tagihan" besar>
                    {formatRupiah(invoice.sisaTagihan)}
                  </Baris>
                </dl>
              </>
            ) : (
              <p className="text-sm text-muted">Tagihan dibuat setelah harga konsultasi ditetapkan.</p>
            )}
            {p.payments.length > 0 && (
              <ul className="mt-4 divide-y divide-line border-t border-line">
                {p.payments.map((b) => (
                  <li key={b._id} className="py-4 text-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">
                          {labelJenisBayar[b.jenis]} · {formatRupiah(b.jumlah)}
                        </p>
                        <p className="text-muted">
                          {labelMetode[b.metode]} · {formatTanggal(b.dibayarAt)}
                        </p>
                      </div>
                      <LencanaVerifikasi status={b.statusVerifikasi} />
                    </div>
                    {b.catatanPelanggan && (
                      <p className="mt-1 text-muted">Catatan: {b.catatanPelanggan}</p>
                    )}
                    {b.alasanTolak && <p className="mt-1 text-clay-deep">{b.alasanTolak}</p>}
                    {b.adaBukti && (
                      <TombolLuar
                        href={`/api/pembayaran/${b._id}/bukti`}
                        varian="polos"
                        className="-ml-5"
                      >
                        Lihat bukti
                      </TombolLuar>
                    )}
                    {b.statusVerifikasi === "pending" && b.metode === "transfer" && (
                      <VerifikasiBukti paymentId={b._id} nomor={p.nomorPesanan} />
                    )}
                  </li>
                ))}
              </ul>
            )}
            {p.pengembalian.length > 0 && (
              <div className="mt-2 border-t border-line pt-4">
                <p className="mb-3 text-sm font-semibold">Dana dikembalikan</p>
                <DaftarPengembalian daftar={p.pengembalian} />
              </div>
            )}
            {invoice && !final && menunggu.length === 0 && !sudahLunas(invoice.statusBayar) && (
              <div className="mt-2 border-t border-line pt-4">
                <p className="mb-2 text-sm font-semibold">Catat pembayaran tunai</p>
                <CatatTunai orderId={p._id} opsi={pilihanBayar(invoice)} />
              </div>
            )}
            {invoice && (
              <TombolTautan href={`/invoice/${p.nomorPesanan}`} varian="garis" className="mt-4 w-full">
                Buka invoice
              </TombolTautan>
            )}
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
        </div>
      </div>
    </>
  );
}
