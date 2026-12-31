import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { NavAdmin } from "@/components/admin/nav-admin";
import { Logo } from "@/components/situs/logo";
import { PengaturanProvider } from "@/components/situs/pengaturan";
import { Pesan } from "@/components/ui/halaman";
import { TombolKeluar } from "@/components/akun/tombol-keluar";
import { wajibAdmin } from "@/lib/guard";
import { bagianPublik } from "@/lib/pengaturan";
import { ambilPengaturan } from "@/lib/pengaturan-server";

export const metadata: Metadata = { title: { default: "Panel admin", template: "%s · Admin" } };

export default async function LayoutAdmin({ children }: { children: ReactNode }) {
  const user = await wajibAdmin();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="tanpa-cetak border-b border-line bg-panel">
        <div className="wadah flex min-h-17 items-center justify-between gap-4 py-3">
          <Logo href="/admin" nama="Koes Busana Admin" sub="Panel operasional" />
          <div className="flex items-center gap-4">
            <p className="hidden text-sm text-muted md:block">{user.name} · Admin</p>
            <TombolKeluar />
          </div>
        </div>
        <NavAdmin />
      </header>
      <main id="isi" className="wadah flex-1 py-6 md:py-12">
        {!user.twoFactorEnabled && (
          <div className="tanpa-cetak mb-6">
            <Pesan judul="Akun admin belum terlindungi penuh">
              Panel ini memuat data pelanggan dan uang.{" "}
              <Link href="/admin/keamanan" className="font-semibold underline">
                Aktifkan verifikasi dua langkah
              </Link>
              .
            </Pesan>
          </div>
        )}
        <PengaturanProvider nilai={bagianPublik(await ambilPengaturan())}>{children}</PengaturanProvider>
      </main>
      <footer className="tanpa-cetak border-t border-line bg-panel">
        <p className="wadah py-5 text-sm text-muted">Koes Busana Admin · Panel operasional</p>
      </footer>
    </div>
  );
}
