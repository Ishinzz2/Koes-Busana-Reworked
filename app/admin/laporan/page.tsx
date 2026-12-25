import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { FormPengeluaran, HapusPengeluaran } from "@/components/admin/pengeluaran";
import { Sel, Tabel } from "@/components/admin/tabel";
import { Pesan } from "@/components/ui/halaman";
import { Baris, JudulKartu, Kartu } from "@/components/ui/kartu";
import { TombolCetak } from "@/components/ui/tombol-cetak";
import { labelMetode } from "@/lib/admin-labels";
import { cn } from "@/lib/cn";
import { formatRupiah, formatTanggal, tanggalWib } from "@/lib/format";
import { wajibAdmin } from "@/lib/guard";
import { ambilLaporan } from "@/lib/laporan";
import { bacaPeriode, hppPesanan } from "@/lib/laporan-hitung";
import { ambilPengaturan } from "@/lib/pengaturan-server";
import { siteName } from "@/lib/site";

export const metadata: Metadata = { title: "Laporan penjualan" };

const geser = (tanggal: string, hari: number) => {
  const d = new Date(`${tanggal}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + hari);
  return d.toISOString().slice(0, 10);
};

function pintasan(hariIni: string) {
  const awalBulan = `${hariIni.slice(0, 8)}01`;
  const akhirBulanLalu = geser(awalBulan, -1);
  return [
    { label: "Bulan ini", dari: awalBulan, sampai: hariIni },
    { label: "Bulan lalu", dari: `${akhirBulanLalu.slice(0, 8)}01`, sampai: akhirBulanLalu },
    { label: "30 hari terakhir", dari: geser(hariIni, -29), sampai: hariIni },
    { label: "Tahun ini", dari: `${hariIni.slice(0, 4)}-01-01`, sampai: hariIni },
  ];
}

function Angka({
  label,
  nilai,
  catatan,
  menonjol,
}: {
  label: string;
  nilai: string;
  catatan?: ReactNode;
  menonjol?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-panel border border-line bg-panel p-4 md:p-5",
        menonjol && "border-olive-deep/35 bg-sage",
      )}
    >
      <p className="eyebrow">{label}</p>
      <p className="mt-2 font-serif text-2xl font-semibold tabular-nums">{nilai}</p>
      {catatan && <p className="mt-1 text-xs text-muted">{catatan}</p>}
    </div>
  );
}

export default async function LaporanAdmin({ searchParams }: PageProps<"/admin/laporan">) {
  await wajibAdmin();
  const q = await searchParams;
  const hariIni = tanggalWib();
  const periode = bacaPeriode(q.dari, q.sampai, hariIni);
  const [{ hasil: h, selesai, pengeluaran }, { toko }] = await Promise.all([
    ambilLaporan(periode),
    ambilPengaturan(),
  ]);
  const rugi = (n: number) => (n < 0 ? "text-clay-deep" : undefined);

  return (
    <div className="laporan-cetak">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow hidden print:block">
            {siteName} · {toko.alamatLengkap}
          </p>
          <h1 className="judul-1">Laporan penjualan</h1>
          <p className="mt-1 text-muted">
            Periode {formatTanggal(periode.dari)} – {formatTanggal(periode.sampai)}
            <span className="hidden print:inline"> · dicetak {formatTanggal(new Date().toISOString())}</span>
          </p>
        </div>
        <div className="tanpa-cetak">
          <TombolCetak />
        </div>
      </header>

      <Kartu className="tanpa-cetak mb-5">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1.5 text-sm font-semibold">
            Dari
            <input
              type="date"
              name="dari"
              defaultValue={periode.dari}
              max={hariIni}
              className="min-h-11 rounded-tombol border border-line-strong bg-white px-3 font-normal"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold">
            Sampai
            <input
              type="date"
              name="sampai"
              defaultValue={periode.sampai}
              max={hariIni}
              className="min-h-11 rounded-tombol border border-line-strong bg-white px-3 font-normal"
            />
          </label>
          <button
            type="submit"
            className="min-h-11 rounded-tombol bg-olive-deep px-5 text-sm font-semibold text-paper hover:bg-olive-hover"
          >
            Tampilkan
          </button>
          <nav aria-label="Pintasan periode" className="flex flex-wrap gap-2 lg:ml-auto">
            {pintasan(hariIni).map((p) => {
              const aktif = p.dari === periode.dari && p.sampai === periode.sampai;
              return (
                <Link
                  key={p.label}
                  href={`/admin/laporan?dari=${p.dari}&sampai=${p.sampai}`}
                  aria-current={aktif ? "true" : undefined}
                  className="flex min-h-11 items-center rounded-tombol border border-line-strong px-4 text-sm hover:border-ink aria-[current]:border-ink aria-[current]:bg-ink aria-[current]:text-paper"
                >
                  {p.label}
                </Link>
              );
            })}
          </nav>
        </form>
      </Kartu>

      {h.hppBelumLengkap > 0 && (
        <Pesan className="mb-5 tanpa-cetak" judul="Biaya bahan mungkin belum lengkap">
          {h.hppBelumLengkap} pesanan selesai tidak punya catatan pemakaian bahan atau memakai bahan tanpa
          harga beli. Lengkapi harga di halaman{" "}
          <Link href="/admin/inventaris" className="font-semibold underline">
            Stok bahan
          </Link>{" "}
          agar laba lebih akurat.
        </Pesan>
      )}

      <section aria-label="Ringkasan laba" className="mb-5 grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
        <Angka
          label="Penjualan"
          nilai={formatRupiah(h.penjualan)}
          catatan={`${h.jumlahSelesai} pesanan diserahkan`}
        />
        <Angka
          label="Laba kotor"
          nilai={formatRupiah(h.labaKotor)}
          catatan={`Margin ${h.marginKotor.toLocaleString("id-ID")}%`}
        />
        <Angka
          label="Laba bersih"
          menonjol
          nilai={formatRupiah(h.labaBersih)}
          catatan={`Margin ${h.marginBersih.toLocaleString("id-ID")}%`}
        />
        <Angka
          label="Kas masuk"
          nilai={formatRupiah(h.kasBersih)}
          catatan={
            h.dikembalikan > 0
              ? `Setelah ${formatRupiah(h.dikembalikan)} dikembalikan ke pelanggan`
              : "Pembayaran diterima dalam periode"
          }
        />
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_24rem]">
        <div className="grid min-w-0 gap-5">
          <Kartu>
            <JudulKartu>Laba rugi</JudulKartu>
            <dl>
              <Baris label="Penjualan busana">{formatRupiah(h.penjualan)}</Baris>
              <Baris label="Biaya bahan (HPP)">
                <span className="tabular-nums">−{formatRupiah(h.hpp)}</span>
              </Baris>
              <Baris label="Laba kotor" besar>
                <span className={rugi(h.labaKotor)}>{formatRupiah(h.labaKotor)}</span>
              </Baris>
              <Baris label="Beban operasional">
                <span className="tabular-nums">−{formatRupiah(h.bebanOperasional)}</span>
              </Baris>
              <Baris label="Laba bersih" besar>
                <span className={rugi(h.labaBersih)}>{formatRupiah(h.labaBersih)}</span>
              </Baris>
            </dl>
            <p className="mt-3 text-xs text-muted">
              Penjualan diakui saat pesanan diserahkan. Ongkos kirim tidak dihitung sebagai penjualan. HPP memakai harga beli bahan yang tercatat saat ini.
            </p>
          </Kartu>

          <Kartu>
            <JudulKartu>Pesanan diserahkan</JudulKartu>
            {selesai.length === 0 ? (
              <p className="text-sm text-muted">Belum ada pesanan yang diserahkan dalam periode ini.</p>
            ) : (
              <Tabel kepala={["Nomor", "Pelanggan", "Diserahkan", "Penjualan", "Biaya bahan", "Laba kotor"]}>
                {selesai.map((p) => {
                  const hpp = hppPesanan(p);
                  return (
                    <tr key={p._id}>
                      <Sel>
                        <Link
                          href={`/admin/pesanan/${p.nomorPesanan}`}
                          className="font-semibold whitespace-nowrap underline"
                        >
                          {p.nomorPesanan}
                        </Link>
                      </Sel>
                      <Sel>{p.namaPemesan}</Sel>
                      <Sel>{formatTanggal(p.tanggalSerah)}</Sel>
                      <Sel className="tabular-nums">{formatRupiah(p.totalHarga)}</Sel>
                      <Sel className="tabular-nums">
                        {p.bahan.length ? formatRupiah(hpp) : "Tidak tercatat"}
                      </Sel>
                      <Sel className={cn("font-semibold tabular-nums", rugi(p.totalHarga - hpp))}>
                        {formatRupiah(p.totalHarga - hpp)}
                      </Sel>
                    </tr>
                  );
                })}
              </Tabel>
            )}
          </Kartu>

          <Kartu>
            <JudulKartu>Pengeluaran operasional</JudulKartu>
            {pengeluaran.length === 0 ? (
              <p className="text-sm text-muted">Belum ada pengeluaran dalam periode ini.</p>
            ) : (
              <Tabel kepala={["Tanggal", "Kategori", "Catatan", "Jumlah", ""]}>
                {pengeluaran.map((e) => (
                  <tr key={e._id}>
                    <Sel>{formatTanggal(e.tanggal)}</Sel>
                    <Sel>{e.kategori}</Sel>
                    <Sel className="text-muted">{e.catatan ?? "-"}</Sel>
                    <Sel className="font-semibold tabular-nums">{formatRupiah(e.jumlah)}</Sel>
                    <Sel className="tanpa-cetak">
                      <HapusPengeluaran id={e._id} label={`${e.kategori} ${formatRupiah(e.jumlah)}`} />
                    </Sel>
                  </tr>
                ))}
              </Tabel>
            )}
          </Kartu>
        </div>

        <div className="grid gap-5">
          <Kartu>
            <JudulKartu>Metrik pendukung</JudulKartu>
            <dl>
              <Baris label="Pesanan baru masuk">{h.pesananBaru}</Baris>
              <Baris label="Pesanan diserahkan">{h.jumlahSelesai}</Baris>
              <Baris label="Pesanan dibatalkan">{h.dibatalkan}</Baris>
              <Baris label="Potong terjual">{h.potongTerjual}</Baris>
              <Baris label="Rata-rata nilai pesanan">{formatRupiah(h.rataRataPesanan)}</Baris>
              <Baris label="Piutang pesanan aktif">{formatRupiah(h.piutang)}</Baris>
            </dl>
          </Kartu>
          <Kartu>
            <JudulKartu>Kas masuk per cara bayar</JudulKartu>
            {h.kasPerMetode.length === 0 ? (
              <p className="text-sm text-muted">Belum ada pembayaran diterima.</p>
            ) : (
              <dl>
                {h.kasPerMetode.map((k) => (
                  <Baris key={k.metode} label={labelMetode[k.metode] ?? k.metode}>
                    {formatRupiah(k.jumlah)}
                  </Baris>
                ))}
                {h.dikembalikan > 0 && (
                  <Baris label="Dikembalikan ke pelanggan">−{formatRupiah(h.dikembalikan)}</Baris>
                )}
              </dl>
            )}
          </Kartu>
          {h.produkTerlaris.length > 0 && (
            <Kartu>
              <JudulKartu>Produk terlaris</JudulKartu>
              <ol className="grid gap-2 text-sm">
                {h.produkTerlaris.map((p, i) => (
                  <li key={p.nama} className="flex justify-between gap-3">
                    <span>
                      {i + 1}. {p.nama}
                    </span>
                    <span className="font-semibold">{p.jumlah} potong</span>
                  </li>
                ))}
              </ol>
            </Kartu>
          )}
          {h.pengeluaranPerKategori.length > 0 && (
            <Kartu>
              <JudulKartu>Beban per kategori</JudulKartu>
              <dl>
                {h.pengeluaranPerKategori.map((k) => (
                  <Baris key={k.kategori} label={k.kategori}>
                    {formatRupiah(k.jumlah)}
                  </Baris>
                ))}
              </dl>
            </Kartu>
          )}
          <Kartu className="tanpa-cetak">
            <JudulKartu>Catat pengeluaran</JudulKartu>
            <FormPengeluaran hariIni={hariIni} />
          </Kartu>
        </div>
      </div>
    </div>
  );
}
