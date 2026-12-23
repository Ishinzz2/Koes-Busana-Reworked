import type { ReactNode } from "react";
import { modeLokal } from "@/sanity/lib/konfigurasi";
import { BahasaProvider } from "./bahasa";
import { Footer } from "./footer";
import { Header } from "./header";
import { ambilPengaturan } from "@/lib/pengaturan-server";
import { bagianPublik } from "@/lib/pengaturan";
import { PengaturanProvider } from "./pengaturan";
import { SesiProvider } from "./sesi";

export async function Kerangka({ children }: { children: ReactNode }) {
  const pengaturan = bagianPublik(await ambilPengaturan());
  return (
    <PengaturanProvider nilai={pengaturan}>
    <BahasaProvider>
      <SesiProvider>
      <div className="flex min-h-dvh flex-col">
        <a
          href="#isi"
          className="sr-only z-50 rounded-tombol bg-olive-deep px-4 py-3 text-paper focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Langsung ke isi
        </a>
        {modeLokal && (
          <p className="tanpa-cetak bg-sand px-5 py-1.5 text-center text-xs leading-5 text-clay-deep">
            Mode lokal: data dan pembayaran hanya contoh, tersimpan di komputer ini.
          </p>
        )}
        <Header />
        <main id="isi" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <Footer pengaturan={pengaturan} />
      </div>
    </SesiProvider>
    </BahasaProvider>
    </PengaturanProvider>
  );
}
