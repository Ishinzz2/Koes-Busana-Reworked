import { Check } from "lucide-react";
import { TombolWa } from "@/components/situs/tautan-wa";
import { Penggaris } from "@/components/ui/halaman";
import { Baris, JudulKartu, Kartu } from "@/components/ui/kartu";
import { LencanaBayar } from "@/components/ui/lencana";
import { TombolTautan } from "@/components/ui/tombol";
import { toko } from "@/lib/site";
import { LangkahPesanan } from "./langkah";

const berikutnya = [
  ["Harga ditetapkan", "Kami memeriksa model, bahan, dan ongkos kirim, lalu menetapkan harga final."],
  ["Bayar DP 50%", "Lewat QRIS, GoPay, atau transfer bank dari halaman pesanan."],
  ["Kain dipotong", "Produksi dimulai setelah DP diterima. Setiap tahap tercatat di akunmu."],
  ["Lunasi dan terima", "Sisa dibayar sebelum pesanan diambil atau dikirim."],
];

export function PesananTersimpan({ nomor }: { nomor: string }) {
  return (
    <>
      <LangkahPesanan aktif={3} selesai />
      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr] lg:gap-10">
        <Kartu className="md:p-8">
          <p role="status" className="flex items-center gap-2 text-sm font-semibold text-olive-deep">
            <Check aria-hidden className="size-4" /> Pesanan tersimpan
          </p>
          <h1 className="judul-2 mt-3">Pesananmu sudah kami terima.</h1>
          <Penggaris className="my-5" />
          <p className="text-muted">
            Kami akan menetapkan harga final dan target selesai, lalu mengabarimu. Belum ada yang perlu
            dibayar sekarang.
          </p>
          <dl className="mt-5 border-t border-line pt-3">
            <Baris label="Nomor pesanan">{nomor}</Baris>
            <Baris label="Status pembayaran">
              <LencanaBayar status="menunggu_harga" />
            </Baris>
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            <TombolTautan href={`/pesanan-saya/${nomor}`}>Pantau pesanan</TombolTautan>
            <TombolTautan href="/katalog" varian="garis">
              Kembali ke katalog
            </TombolTautan>
          </div>
        </Kartu>
        <div className="grid gap-5">
          <Kartu>
            <JudulKartu>Langkah berikutnya</JudulKartu>
            <ol className="grid gap-4">
              {berikutnya.map(([judul, teks], i) => (
                <li key={judul} className="flex gap-3 text-sm">
                  <span
                    aria-hidden
                    className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-linen text-xs font-semibold"
                  >
                    {i + 1}
                  </span>
                  <span>
                    <span className="block font-semibold">{judul}</span>
                    <span className="text-muted">{teks}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Kartu>
          <div className="rounded-panel bg-sage p-5 text-sm md:p-6">
            <p className="font-semibold">Butuh bantuan?</p>
            <p className="mt-1 mb-3 text-muted">Kami membalas pada jam layanan, {toko.jam}.</p>
            <TombolWa pesan={`Halo Koes Busana, saya ingin bertanya tentang pesanan ${nomor}.`} />
          </div>
        </div>
      </div>
    </>
  );
}
