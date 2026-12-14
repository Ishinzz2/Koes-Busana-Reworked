import type { Metadata } from "next";
import { VerifikasiEmail } from "@/components/akun/verifikasi-email";
import { KepalaHalaman, Pesan } from "@/components/ui/halaman";

export const metadata: Metadata = { title: "Verifikasi email", referrer: "no-referrer" };

export default async function HalamanVerifikasi({ searchParams }: PageProps<"/verifikasi-email">) {
  const { token } = await searchParams;
  return (
    <div className="wadah py-8 md:py-16">
      <KepalaHalaman eyebrow="Akun" judul="Verifikasi email" />
      <div className="max-w-xl">
        {typeof token === "string" && token ? (
          <VerifikasiEmail token={token} />
        ) : (
          <Pesan nada="galat">Tautan tidak lengkap. Buka langsung dari email.</Pesan>
        )}
        <p className="mt-6 text-sm text-muted">
          Belum menerima email? Periksa folder spam lebih dulu, lalu kirim ulang dari halaman akun.
        </p>
      </div>
    </div>
  );
}
