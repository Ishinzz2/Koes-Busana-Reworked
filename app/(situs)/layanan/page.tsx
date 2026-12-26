import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import { AjakanAkhir } from "@/components/situs/bagian";
import { TombolWa } from "@/components/situs/tautan-wa";
import { KepalaHalaman } from "@/components/ui/halaman";
import { ambilPengaturan } from "@/lib/pengaturan-server";
import { formatNomorWa } from "@/lib/site";

export const metadata: Metadata = {
  title: "Layanan dan kontak",
  description: "Pertanyaan yang sering diajukan tentang pesanan, ukuran, pembayaran, dan pengiriman.",
};

const faqDari = (dpPersen: number) => [
  {
    tanya: "Apakah bisa memesan model di luar katalog?",
    jawab:
      "Bisa. Buka halaman Desain custom, lalu kirim foto referensi dan ceritakan modelnya. Bahan, target selesai, dan harganya disepakati dulu. Kamu baru membayar setelah setuju.",
  },
  {
    tanya: "Bagaimana memesan seragam untuk sekolah, kantor, atau komunitas?",
    jawab:
      "Buka menu Seragam, lalu kirim desainmu. Isi jumlah potong untuk ukuran S sampai XXL, atau atur jadwal untuk diukur di tempat jahit. Harga mengikuti desain, bahan, dan jumlahnya, dan kamu baru membayar setelah setuju. Belum punya desain? Pilih model seragam yang ada di katalog.",
  },
  {
    tanya: "Bagaimana cara mengirim ukuran?",
    jawab:
      "Saat memesan kamu bisa memilih ukuran standar, mengisi ukuran badan dalam cm atau inci (yang wajib diisi mengikuti jenis pakaiannya), atau diukur di tempat jahit. Simpan sebagai profil ukuran di akunmu supaya tidak perlu mengukur ulang. Cara mengukurnya ada di halaman Panduan ukuran.",
  },
  {
    tanya: "Berapa lama waktu pengerjaan?",
    jawab:
      "Umumnya 3 sampai 7 hari, tergantung model dan antrean. Target selesai ditetapkan admin setelah pesanan masuk dan terlihat di halaman pesanan.",
  },
  {
    tanya: "Bagaimana sistem pembayarannya?",
    jawab:
      `Kamu membayar sesuai harga katalog saat memesan: DP ${dpPersen}% agar produksi dimulai, lalu melunasi sisanya sebelum pesanan diambil atau dikirim. QRIS dan GoPay terverifikasi otomatis. Transfer bank dicek admin setelah kamu mengunggah foto bukti. Pembayaran tunai diterima di toko. Untuk model berharga konsultasi, pembayaran dibuka setelah admin menetapkan harganya.`,
  },
  {
    tanya: "Apakah bisa dikirim ke luar kota?",
    jawab:
      "Bisa, melalui ekspedisi. Ongkos kirim ditanggung pemesan dan belum termasuk dalam total pesanan. Nomor resi tampil di halaman pesanan setelah dikirim.",
  },
];

export default async function HalamanLayanan() {
  const { toko, whatsapp, dpPersen } = await ambilPengaturan();
  const faq = faqDari(dpPersen);
  return (
    <div className="wadah py-8 md:py-16">
      <KepalaHalaman eyebrow="Bantuan" judul="Layanan dan kontak">
        Jawaban atas pertanyaan yang paling sering ditanyakan pelanggan, dan cara menghubungi kami.
      </KepalaHalaman>
      <div className="grid items-start gap-8 lg:grid-cols-[24rem_1fr] lg:gap-16">
        <section className="rounded-panel bg-linen p-6">
          <h2 className="judul-3">Hubungi Koes Busana</h2>
          <dl className="mt-4 grid gap-4 text-sm">
            {whatsapp && (
              <div>
                <dt className="eyebrow">WhatsApp</dt>
                <dd className="mt-1 font-semibold">{formatNomorWa(whatsapp)}</dd>
              </div>
            )}
            <div>
              <dt className="eyebrow">Jam layanan</dt>
              <dd className="mt-1 font-semibold">{toko.jam}</dd>
            </div>
            <div>
              <dt className="eyebrow">Lokasi</dt>
              <dd className="mt-1 font-semibold">{toko.alamatLengkap}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm text-muted">
            Pesan di luar jam layanan kami balas pada hari kerja berikutnya.
          </p>
          <TombolWa
            varian="utama"
            className="mt-5 w-full"
            pesan="Halo Koes Busana, saya ingin bertanya tentang layanan jahit."
          />
        </section>
        <section aria-labelledby="judul-faq">
          <h2 id="judul-faq" className="judul-3 mb-4">
            Pertanyaan yang sering diajukan
          </h2>
          <div className="divide-y divide-line border-y border-line">
            {faq.map(({ tanya, jawab }, i) => (
              <details key={tanya} name="faq" open={i === 0} className="group">
                <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
                  {tanya}
                  <ChevronDown
                    aria-hidden
                    className="size-5 shrink-0 transition-transform group-open:rotate-180"
                  />
                </summary>
                <p className="max-w-2xl pb-5 text-muted">{jawab}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
      <div className="mt-12 md:mt-20">
        <AjakanAkhir judul="Belum menemukan jawaban?">
          Mulai pesanan, atau tanyakan langsung lewat WhatsApp.
        </AjakanAkhir>
      </div>
    </div>
  );
}
