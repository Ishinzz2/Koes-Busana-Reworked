import type { Metadata } from "next";
import { Dokumen } from "@/components/situs/dokumen";
import { formatNomorWa, toko, whatsappNumber } from "@/lib/site";

export const metadata: Metadata = { title: "Syarat dan ketentuan" };

export default function HalamanSyarat() {
  return (
    <Dokumen
      judul="Syarat dan ketentuan"
      pengantar="Ketentuan penggunaan situs dan pemesanan busana di Koes Busana."
      berlaku="1 Desember 2026"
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
              Pilih produk, isi detail pesanan, lalu simpan. Pesanan yang tersimpan belum mengikat: kamu
              baru membayar setelah melihat harga final.
            </p>
          ),
        },
        {
          id: "pembayaran",
          judul: "Harga dan pembayaran",
          isi: (
            <>
              <p>
                Harga di katalog adalah perkiraan. Harga final menyesuaikan bahan, ukuran, dan detail
                jahitan, dan ditetapkan sebelum pembayaran diminta.
              </p>
              <p>
                Produksi dimulai setelah DP 50% diterima. Sisa tagihan dilunasi sebelum pesanan diambil
                atau dikirim. Pembayaran bisa lewat QRIS, GoPay, transfer bank, atau tunai di toko.
              </p>
            </>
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
              dan masuk ke tagihan. Nomor resi tampil di halaman pesanan.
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
              {whatsappNumber && `WhatsApp ${formatNomorWa(whatsappNumber)}, `}
              {toko.jam}.
            </p>
          ),
        },
      ]}
    />
  );
}
