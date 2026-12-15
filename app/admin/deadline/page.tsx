import type { Metadata } from "next";
import { TabelPesanan } from "@/components/admin/tabel-pesanan";
import { KepalaHalaman } from "@/components/ui/halaman";
import { JudulKartu, Kartu } from "@/components/ui/kartu";
import { HARI_DEADLINE, ambilDeadline, type BarisPesanan } from "@/lib/admin-data";
import { wajibAdmin } from "@/lib/guard";

export const metadata: Metadata = { title: "Deadline" };

export default async function DeadlineAdmin() {
  await wajibAdmin();
  const { terlewat, mendekat } = await ambilDeadline();
  return (
    <>
      <KepalaHalaman judul="Deadline">
        Pesanan aktif yang sudah lewat target atau jatuh tempo dalam {HARI_DEADLINE} hari.
      </KepalaHalaman>
      <div className="grid gap-5">
        <Bagian judul="Terlewat" pesanan={terlewat} kosong="Tidak ada pesanan yang lewat target." />
        <Bagian
          judul={`Jatuh tempo dalam ${HARI_DEADLINE} hari`}
          pesanan={mendekat}
          kosong="Tidak ada pesanan yang mendekati target."
        />
      </div>
    </>
  );
}

function Bagian({
  judul,
  pesanan,
  kosong,
}: {
  judul: string;
  pesanan: BarisPesanan[];
  kosong: string;
}) {
  return (
    <Kartu>
      <JudulKartu>
        {judul} ({pesanan.length})
      </JudulKartu>
      {pesanan.length > 0 ? (
        <TabelPesanan pesanan={pesanan} />
      ) : (
        <p className="text-sm text-muted">{kosong}</p>
      )}
    </Kartu>
  );
}
