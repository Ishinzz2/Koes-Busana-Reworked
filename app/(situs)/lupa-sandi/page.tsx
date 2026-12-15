import type { Metadata } from "next";
import Link from "next/link";
import { FormLupaSandi } from "@/components/akun/form-sandi";
import { PanelAuth } from "@/components/akun/panel-auth";

export const metadata: Metadata = { title: "Lupa kata sandi" };

export default function HalamanLupaSandi() {
  return (
    <PanelAuth
      judul="Lupa kata sandi"
      pengantar="Masukkan email akunmu. Kami kirim tautan untuk membuat kata sandi baru."
      sisi={{
        judul: "Riwayat jahitanmu tetap aman.",
        teks: "Pesanan, status produksi, dan profil ukuran tidak berubah saat kata sandi diganti.",
        poin: [
          "Tautan dikirim ke email terdaftar, bukan ke WhatsApp.",
          "Setelah kata sandi baru tersimpan, semua perangkat perlu masuk ulang.",
        ],
      }}
    >
      <FormLupaSandi />
      <p className="mt-5 text-sm text-muted">
        Ingat kata sandi?{" "}
        <Link href="/masuk" className="font-semibold text-ink underline">
          Kembali ke halaman masuk
        </Link>
      </p>
    </PanelAuth>
  );
}
