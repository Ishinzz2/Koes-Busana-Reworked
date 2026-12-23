import Link from "next/link";
import { TabelPesanan } from "@/components/admin/tabel-pesanan";
import { KepalaHalaman, Pesan } from "@/components/ui/halaman";
import { Baris, JudulKartu, Kartu } from "@/components/ui/kartu";
import { TombolTautan } from "@/components/ui/tombol";
import { HARI_DEADLINE, ambilRingkasan } from "@/lib/admin-data";
import { labelJenisBayar } from "@/lib/admin-labels";
import { cn } from "@/lib/cn";
import { menungguDitangani } from "@/lib/batas-tangani";
import { formatRupiah, formatTanggal, formatWaktu } from "@/lib/format";
import { wajibAdmin } from "@/lib/guard";
import { sapuBatasWaktu } from "@/lib/batal-otomatis";

export default async function RingkasanAdmin() {
  await wajibAdmin();
  await sapuBatasWaktu();
  const { aktif, menunggu, menipis, deadline, batalOtomatis, perluDikembalikan } = await ambilRingkasan();
  // Harga hanya ditetapkan untuk model konsultasi; target untuk semua pesanan.
  const butuhHarga = aktif.filter((p) => p.statusPembayaran === "menunggu_harga" || !p.deadline);
  const belumDitangani = aktif
    .filter(menungguDitangani)
    .sort((a, b) => a.batasTanganiAt!.localeCompare(b.batasTanganiAt!));
  const jumlahDeadline = deadline.terlewat.length + deadline.mendekat.length;

  const kartu = [
    {
      label: "Perlu harga atau target",
      jumlah: butuhHarga.length,
      teks: `${aktif.length} pesanan sedang berjalan`,
      href: "/admin/pesanan?status=baru",
      genting: butuhHarga.length > 0,
    },
    {
      label: "Bukti transfer",
      jumlah: menunggu.length,
      teks: "Menunggu diperiksa",
      href: "/admin/pembayaran",
      genting: menunggu.length > 0,
    },
    {
      label: "Bahan menipis",
      jumlah: menipis.length,
      teks: "Di batas minimum atau kurang",
      href: "/admin/inventaris",
      genting: menipis.length > 0,
    },
    {
      label: "Deadline",
      jumlah: jumlahDeadline,
      teks: `${deadline.terlewat.length} terlewat, ${deadline.mendekat.length} dalam ${HARI_DEADLINE} hari`,
      href: "/admin/deadline",
      genting: deadline.terlewat.length > 0,
    },
  ];

  return (
    <>
      <KepalaHalaman judul="Ringkasan">Hal yang perlu perhatian hari ini.</KepalaHalaman>
      {belumDitangani.length > 0 && (
        <Pesan nada="galat" className="mb-5" judul={`${belumDitangani.length} pesanan belum ditangani`}>
          Paling dekat{" "}
          <Link href={`/admin/pesanan/${belumDitangani[0].nomorPesanan}`} className="font-semibold underline">
            {belumDitangani[0].nomorPesanan}
          </Link>
          , batasnya {formatWaktu(belumDitangani[0].batasTanganiAt)}. Lewat batas, pesanan dibatalkan otomatis.
        </Pesan>
      )}
      <ul className="mb-5 grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
        {kartu.map((k) => (
          <li key={k.label}>
            <Link
              href={k.href}
              className="block h-full rounded-panel border border-line bg-panel p-4 hover:border-line-strong md:p-6"
            >
              <span className="eyebrow block">{k.label}</span>
              <span
                className={cn(
                  "mt-2 block font-serif text-3xl font-semibold",
                  k.genting && "text-clay-deep"
                )}
              >
                {k.jumlah}
              </span>
              <span className="mt-1 block text-sm text-muted">{k.teks}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
        <Kartu className="min-w-0">
          <JudulKartu>Pesanan dalam proses</JudulKartu>
          {aktif.length > 0 ? (
            <TabelPesanan pesanan={aktif.slice(0, 8)} />
          ) : (
            <p className="text-sm text-muted">Belum ada pesanan yang berjalan.</p>
          )}
          <TombolTautan href="/admin/pesanan" varian="garis" className="mt-5">
            Semua pesanan
          </TombolTautan>
        </Kartu>
        <div className="grid gap-5">
          {perluDikembalikan.length > 0 && (
            <Kartu>
              <JudulKartu>Dana perlu dikembalikan</JudulKartu>
              <ul className="grid gap-3 text-sm">
                {perluDikembalikan.map((p) => (
                  <li key={p.orderId}>
                    <Link href={`/admin/pesanan/${p.nomorPesanan}`} className="font-semibold underline">
                      {p.nomorPesanan}
                    </Link>{" "}
                    {p.namaPemesan}
                    <span className="block font-semibold text-clay-deep">{formatRupiah(p.sisa)}</span>
                    <span className="block text-muted">
                      {p.status === "dibatalkan" ? "Pesanan dibatalkan" : "Kelebihan bayar"}, sejak{" "}
                      {formatTanggal(p.sejak)}
                    </span>
                  </li>
                ))}
              </ul>
            </Kartu>
          )}
          {batalOtomatis.length > 0 && (
            <Kartu>
              <JudulKartu>Batal otomatis, 7 hari terakhir</JudulKartu>
              <ul className="grid gap-3 text-sm">
                {batalOtomatis.map((p) => (
                  <li key={p._id}>
                    <Link href={`/admin/pesanan/${p.nomorPesanan}`} className="font-semibold underline">
                      {p.nomorPesanan}
                    </Link>{" "}
                    {p.namaPemesan}
                    <span className="block text-muted">{formatWaktu(p.dibatalkanOtomatisAt)}</span>
                    {p.bukti > 0 && (
                      <span className="block font-semibold text-clay-deep">Periksa bukti transfernya</span>
                    )}
                  </li>
                ))}
              </ul>
            </Kartu>
          )}
          <Kartu>
            <JudulKartu>Bukti transfer menunggu</JudulKartu>
            {menunggu.length > 0 ? (
              <>
                <dl>
                  {menunggu.slice(0, 5).map((p) => (
                    <Baris key={p._id} label={p.nomorPesanan}>
                      {labelJenisBayar[p.jenis]} · {formatRupiah(p.jumlah)}
                    </Baris>
                  ))}
                </dl>
                <TombolTautan href="/admin/pembayaran" className="mt-4 w-full">
                  Periksa sekarang
                </TombolTautan>
              </>
            ) : (
              <p className="text-sm text-muted">Semua bukti sudah diperiksa.</p>
            )}
          </Kartu>
          <Kartu>
            <JudulKartu>Bahan menipis</JudulKartu>
            {menipis.length > 0 ? (
              <>
                <dl>
                  {menipis.map((b) => (
                    <Baris key={b._id} label={`${b.nama} ${b.warna}`}>
                      <span className="text-clay-deep">
                        {b.stokSaatIni.toLocaleString("id-ID")} {b.satuan}
                      </span>{" "}
                      <span className="font-normal text-muted">dari batas {b.batasMinimum}</span>
                    </Baris>
                  ))}
                </dl>
                <TombolTautan href="/admin/inventaris" varian="garis" className="mt-4 w-full">
                  Catat mutasi stok
                </TombolTautan>
              </>
            ) : (
              <p className="text-sm text-muted">Stok semua bahan di atas batas minimum.</p>
            )}
          </Kartu>
        </div>
      </div>
    </>
  );
}
