import type { Metadata } from "next";
import { Dokumen } from "@/components/situs/dokumen";
import { TombolWa } from "@/components/situs/tautan-wa";

export const metadata: Metadata = { title: "Kebijakan privasi" };

export default function HalamanPrivasi() {
  return (
    <Dokumen
      judul="Kebijakan privasi"
      pengantar="Cara Koes Busana memakai informasi yang kamu isi melalui situs ini."
      berlaku="1 Desember 2026"
      pasal={[
        {
          id: "informasi",
          judul: "Informasi yang kami kumpulkan",
          isi: (
            <>
              <p>Akun: nama, email, nomor WhatsApp, dan kata sandi dalam bentuk teracak.</p>
              <p>
                Pesanan: produk, ukuran badan, catatan, alamat kirim dan penagihan bila diisi, serta bukti transfer,
                foto revisi, dan foto referensi desain yang kamu unggah.
              </p>
            </>
          ),
        },
        {
          id: "penggunaan",
          judul: "Cara kami memakainya",
          isi: (
            <p>
              Untuk menjahit sesuai ukuran, menetapkan harga, memeriksa pembayaran, mengirim pesanan, dan
              mengabari perubahan statusnya. Kami tidak menjual data pelanggan.
            </p>
          ),
        },
        {
          id: "pihak-lain",
          judul: "Layanan pihak lain",
          isi: (
            <p>
              Data disimpan di Sanity dan Vercel. Pembayaran QRIS dan GoPay diproses Midtrans, yang
              menerima nama, email, nomor WhatsApp, dan nominal. Email dikirim melalui layanan email pihak ketiga, misalnya Gmail.
            </p>
          ),
        },
        {
          id: "keamanan",
          judul: "Keamanan",
          isi: (
            <p>
              Kata sandi tidak pernah disimpan dalam bentuk asli. Bukti pembayaran dan foto yang kamu unggah hanya bisa dibuka oleh
              kamu dan admin toko. Situs ini hanya memakai cookie untuk menjaga kamu tetap masuk, bukan
              untuk iklan.
            </p>
          ),
        },
        {
          id: "hak",
          judul: "Melihat, mengubah, dan menghapus data",
          isi: (
            <>
              <p>
                Nama, nomor WhatsApp, dan profil ukuran bisa diubah dari halaman akun. Untuk salinan data
                atau penutupan akun, hubungi kami lewat WhatsApp. Kami memastikan dulu bahwa permintaan
                datang dari pemilik akun.
              </p>
              <div>
                <TombolWa pesan="Halo Koes Busana, saya ingin mengajukan permintaan tentang data akun saya." />
              </div>
            </>
          ),
        },
      ]}
    />
  );
}
