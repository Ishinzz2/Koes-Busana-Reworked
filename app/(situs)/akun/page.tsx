import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AlamatAkun } from "@/components/akun/alamat-akun";
import { DataDiri } from "@/components/akun/kartu-profil";
import { TombolKeluar } from "@/components/akun/tombol-keluar";
import { KepalaHalaman } from "@/components/ui/halaman";
import { JudulKartu, Kartu } from "@/components/ui/kartu";
import { Lencana } from "@/components/ui/lencana";
import { wajibMasuk } from "@/lib/guard";
import { formatNomorWa } from "@/lib/site";

export const metadata: Metadata = { title: "Akun saya" };

const menuPelanggan = [
  ["Pesanan saya", "Status produksi, pembayaran, dan invoice", "/pesanan-saya"],
  ["Profil ukuran", "Ukuran badan untuk diri sendiri dan keluarga", "/profil-ukuran"],
  ["Wishlist", "Model yang kamu simpan", "/wishlist"],
];
const menuAdmin = [
  ["Panel admin", "Pesanan, pembayaran, inventaris, dan deadline", "/admin"],
  ["Keamanan", "Verifikasi dua langkah", "/admin/keamanan"],
];

export default async function HalamanAkun() {
  const user = await wajibMasuk("/akun");
  const admin = user.role === "admin";

  return (
    <div className="wadah py-6 md:py-12">
      <KepalaHalaman eyebrow="Akun" judul="Akun saya" aksi={<TombolKeluar />}>
        Kelola data diri, ukuran, dan pesananmu.
      </KepalaHalaman>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="grid min-w-0 gap-6">
          <Kartu className="md:p-8">
            <JudulKartu aksi={admin && <Lencana nada="tua">Admin</Lencana>}>Profil</JudulKartu>
            <DataDiri
              nama={user.name}
              email={user.email}
              noWhatsapp={user.noWhatsapp ?? ""}
              tampilWa={user.noWhatsapp ? formatNomorWa(user.noWhatsapp) : ""}
              terverifikasi={user.emailVerified === true}
            />
          </Kartu>
          <Kartu className="md:p-8">
            <JudulKartu>Alamat lengkap</JudulKartu>
            <AlamatAkun alamat={user.alamat ?? null} />
          </Kartu>
        </div>
        <div className="grid gap-6">
          {admin && <Menu judul="Akses admin" isi={menuAdmin} />}
          <Menu judul="Akses cepat" isi={menuPelanggan} />
        </div>
      </div>
    </div>
  );
}

function Menu({ judul, isi }: { judul: string; isi: string[][] }) {
  return (
    <nav aria-label={judul} className="rounded-panel bg-linen p-5 md:p-8">
      <h2 className="eyebrow">{judul}</h2>
      <ul className="mt-3 divide-y divide-beige-3">
        {isi.map(([label, teks, href]) => (
          <li key={href}>
            <Link href={href} className="group flex items-center justify-between gap-4 py-4">
              <span>
                <span className="judul-4 block group-hover:underline">{label}</span>
                <span className="text-sm text-muted">{teks}</span>
              </span>
              <ArrowRight aria-hidden className="size-5 shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
