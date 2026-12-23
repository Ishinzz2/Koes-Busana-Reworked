import type { Metadata } from "next";
import Link from "next/link";
import { BannerDp } from "@/components/pesanan/banner-dp";
import { AlurProduksi } from "@/components/pesanan/alur-produksi";
import { DaftarItem } from "@/components/pesanan/baris-item";
import { KepalaHalaman, Kosong } from "@/components/ui/halaman";
import { Kartu } from "@/components/ui/kartu";
import { LencanaBayar, LencanaStatus } from "@/components/ui/lencana";
import { TombolTautan } from "@/components/ui/tombol";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { petaFoto } from "@/lib/foto";
import { wajibMasuk } from "@/lib/guard";
import { statusTerminal } from "@/lib/order-status";
import { ambilPesananPelanggan } from "@/lib/pesanan-baca";
import { pilihanBayar } from "@/lib/tagihan";

export const metadata: Metadata = { title: "Pesanan saya" };

const saringan = [
  { nilai: "semua", label: "Semua" },
  { nilai: "berjalan", label: "Berjalan" },
  { nilai: "selesai", label: "Selesai" },
];

export default async function HalamanPesananSaya({ searchParams }: PageProps<"/pesanan-saya">) {
  const user = await wajibMasuk("/pesanan-saya");
  const { tampil = "semua" } = await searchParams;
  const semua = await ambilPesananPelanggan(user._id);
  const pesanan = semua.filter(
    (p) => tampil === "semua" || statusTerminal(p.status) === (tampil === "selesai")
  );
  const foto = await petaFoto(pesanan.flatMap((p) => p.items.map((i) => i.slugSnapshot)));

  return (
    <div className="wadah py-6 md:py-12">
      <KepalaHalaman eyebrow="Akun" judul="Pesanan saya">
        Pantau status produksi dan selesaikan pembayaran.
      </KepalaHalaman>

      {semua.length === 0 ? (
        <Kosong
          judul="Belum ada pesanan"
          aksi={<TombolTautan href="/katalog">Lihat katalog</TombolTautan>}
        >
          Pesanan yang kamu buat akan muncul di sini. Mulai dari katalog atau jahit custom.
        </Kosong>
      ) : (
        <>
          <nav aria-label="Saring pesanan" className="mb-6 flex gap-2">
            {saringan.map((s) => (
              <Link
                key={s.nilai}
                href={s.nilai === "semua" ? "/pesanan-saya" : `/pesanan-saya?tampil=${s.nilai}`}
                aria-current={tampil === s.nilai ? "true" : undefined}
                className="flex min-h-11 items-center rounded-full border border-line-strong px-5 text-sm aria-[current]:border-olive-deep aria-[current]:bg-olive-deep aria-[current]:font-semibold aria-[current]:text-paper"
              >
                {s.label}
              </Link>
            ))}
          </nav>
          {pesanan.length === 0 && <p className="py-8 text-muted">Tidak ada pesanan di bagian ini.</p>}
          <ul className="grid gap-5">
            {pesanan.map((p) => {
              const menunggu = p.payments.some((b) => b.statusVerifikasi === "pending");
              const bisaBayar =
                p.invoice && !statusTerminal(p.status) && pilihanBayar(p.invoice).length > 0;
              return (
                <li key={p._id}>
                  <Kartu>
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                      <div>
                        <h2 className="judul-4">{p.nomorPesanan}</h2>
                        <p className="text-sm text-muted">
                          Dipesan {formatTanggal(p.tanggalPesan)}
                          {p.deadline && ` · target ${formatTanggal(p.deadline)}`}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <LencanaStatus status={p.status} />
                        {p.status !== "dibatalkan" && <LencanaBayar status={p.statusPembayaran} />}
                      </div>
                    </div>
                    <BannerDp pesanan={p} ringkas className="mt-5" />
                    <div className="grid gap-6 pt-5 lg:grid-cols-[1fr_18rem] lg:gap-12">
                      <div className="grid gap-5">
                        <DaftarItem items={p.items} foto={foto} harga={false} />
                        {p.status !== "dibatalkan" && (
                          <div className="hidden sm:block">
                            <AlurProduksi status={p.status} />
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col justify-between gap-4 text-sm">
                        <div>
                          <p className="text-muted">{p.invoice ? "Total pesanan" : "Perkiraan total"}</p>
                          <p className="font-serif text-xl font-semibold">
                            {formatRupiah(p.invoice?.totalTagihan ?? p.totalHarga)}
                          </p>
                          <p className="mt-1 text-muted">
                            {menunggu
                              ? "Ada pembayaran yang sedang menunggu."
                              : !p.invoice
                                ? "Kami sedang menetapkan harga."
                                : bisaBayar
                                  ? `Sisa tagihan ${formatRupiah(p.invoice.sisaTagihan)}`
                                  : null}
                          </p>
                        </div>
                        <TombolTautan
                          href={`/pesanan-saya/${p.nomorPesanan}`}
                          varian={bisaBayar && !menunggu ? "utama" : "garis"}
                        >
                          {bisaBayar && !menunggu
                            ? p.statusPembayaran === "dp_terbayar"
                              ? "Lunasi sekarang"
                              : "Bayar sekarang"
                            : "Lihat detail"}
                          <span className="sr-only"> {p.nomorPesanan}</span>
                        </TombolTautan>
                      </div>
                    </div>
                  </Kartu>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
