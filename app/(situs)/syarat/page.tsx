import type { Metadata } from "next";
import { Dokumen } from "@/components/situs/dokumen";
import { teksJam } from "@/lib/batas-tangani";
import { ambilPengaturan } from "@/lib/pengaturan-server";
import { formatNomorWa } from "@/lib/site";

export const metadata: Metadata = { title: "Syarat dan ketentuan" };

export default async function HalamanSyarat() {
  const { toko, whatsapp, dpPersen, batasTanganiJam } = await ambilPengaturan();
  return (
    <Dokumen
      judul="Syarat dan ketentuan"
      pengantar="Ketentuan penggunaan situs dan pemesanan busana di Koes Busana."
      berlaku="24 Desember 2026"
      pasal={[
        {
          id: "penggunaan",
          judul: "Penggunaan situs",
          isi: (
            <p>
              Situs ini menampilkan katalog busana dan menerima pesanan, baik dari katalog maupun jahit
              custom. Kamu bertanggung jawab atas kebenaran data dan ukuran yang diisi.
            </p>
          ),
        },
        {
          id: "produk",
          judul: "Produk dan ketersediaan",
          isi: (
            <p>
              Foto menggambarkan model. Warna dan tekstur kain bisa sedikit berbeda dari layar. Model
              yang ditandai stok habis tidak bisa dipesan langsung, tetapi bisa ditanyakan lewat WhatsApp.
            </p>
          ),
        },
        {
          id: "memesan",
          judul: "Cara memesan",
          isi: (
            <p>
              Pilih produk, isi detail pesanan, lalu simpan. Pesanan mulai dikerjakan setelah DP diterima.
              Bila toko belum menangani pesananmu dalam {teksJam(batasTanganiJam)} sejak dibuat, pesanan dibatalkan
              otomatis dan pembayaran yang sudah diterima dikembalikan.
            </p>
          ),
        },
        {
          id: "pembayaran",
          judul: "Harga dan pembayaran",
          isi: (
            <>
              <p>
                Kamu membayar sesuai harga katalog saat memesan, belum termasuk ongkos kirim. Untuk model berharga konsultasi, admin menetapkan harga sebelum pembayaran diminta.
              </p>
              <p>
                Produksi dimulai setelah DP {dpPersen}% diterima. Sisa tagihan dilunasi sebelum pesanan diambil
                atau dikirim. Pembayaran bisa lewat QRIS, GoPay, transfer bank, atau tunai di toko.
              </p>
            </>
          ),
        },
        {
          id: "desain-custom",
          judul: "Desain custom",
          isi: (
            <p>
              Harga desain custom mengikuti bahan, tingkat kerumitan, dan jumlah, lalu tampil di halaman
              pesanan. Pembayaran pertama berarti kamu menyetujui harga dan catatannya. Selama belum membayar,
              kamu bisa meminta perubahan atau tidak melanjutkan.
            </p>
          ),
        },
        {
          id: "pengerjaan",
          judul: "Perkiraan pengerjaan",
          isi: (
            <p>
              Umumnya 3 sampai 7 hari, tergantung model dan antrean. Target selesai tampil di halaman
              pesanan setelah harga ditetapkan.
            </p>
          ),
        },
        {
          id: "pengiriman",
          judul: "Pengambilan dan pengiriman",
          isi: (
            <p>
              Pesanan bisa diambil di toko atau dikirim melalui ekspedisi. Ongkos kirim ditanggung pemesan
              dan tidak termasuk dalam tagihan di situs ini. Nomor resi tampil di halaman pesanan.
            </p>
          ),
        },
        {
          id: "revisi",
          judul: "Ukuran dan revisi",
          isi: (
            <p>
              Revisi bisa diajukan selama pesanan belum selesai atau dibatalkan. Perubahan yang butuh
              bahan tambahan dapat mengubah biaya, dan selalu kami bicarakan lebih dulu.
            </p>
          ),
        },
        {
          id: "kontak",
          judul: "Hubungi kami",
          isi: (
            <p>
              {whatsapp && `WhatsApp ${formatNomorWa(whatsapp)}, `}
              {toko.jam}.
            </p>
          ),
        },
      ]}
    />
  );
}
