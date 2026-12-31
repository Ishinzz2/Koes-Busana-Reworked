import { useEffect, useSyncExternalStore } from "react";
import { getPublishedId, isDraftId, useClient, type LayoutProps } from "sanity";
import type { TahapKirim } from "../lib/konten";
import { apiVersion } from "./lib/konfigurasi";
import { TIPE_PUBLIK } from "./lib/privat";

type Keadaan = {
  siap: boolean;
  draf: ReadonlySet<string>;
  terbit: ReadonlySet<string>;
  tahap: ReadonlyMap<string, TahapKirim>;
};

// Satu pengamat untuk seluruh Studio; daftar dan formulir membaca hasilnya dari sini.
let keadaan: Keadaan = { siap: false, draf: new Set(), terbit: new Set(), tahap: new Map() };
const pendengar = new Set<() => void>();
const awal = keadaan;

function ubah(ubahan: Partial<Keadaan>) {
  keadaan = { ...keadaan, ...ubahan };
  pendengar.forEach((p) => p());
}

const ubahTahap = (ids: string[], tahap: TahapKirim) =>
  ubah({ tahap: new Map([...keadaan.tahap, ...ids.map((id) => [id, tahap] as const)]) });

export const useKeadaanKonten = () =>
  useSyncExternalStore(
    (p) => {
      pendengar.add(p);
      return () => pendengar.delete(p);
    },
    () => keadaan,
    () => awal
  );

const versiRilis = (id: string) => id.startsWith("versions.");
/** Jeda supaya beberapa perubahan beruntun cukup dikirim sekali. */
const JEDA_MS = 400;

/** "tampil" hanya bila situs memastikan sudah memakai isi terbaru. */
async function kirimKeSitus(ids: string[]) {
  try {
    const jawab = await fetch("/api/katalog/segarkan", { method: "POST", signal: AbortSignal.timeout(20_000) });
    ubahTahap(ids, jawab.ok ? "tampil" : "tertunda");
  } catch {
    ubahTahap(ids, "tertunda");
  }
}

/** Mengamati konten, lalu menyegarkan situs setiap kali ada yang tampil, berubah, atau dihapus. */
export function PengamatKonten(props: LayoutProps) {
  const client = useClient({ apiVersion });

  useEffect(() => {
    const mentah = client.withConfig({ perspective: "raw" });
    const params = { tipe: [...TIPE_PUBLIK] };
    let jeda: ReturnType<typeof setTimeout> | undefined;
    let antre = new Set<string>();

    async function muat() {
      const ids = await mentah.fetch<string[]>(`*[_type in $tipe]._id`, params).catch(() => null);
      if (!ids) return;
      ubah({
        siap: true,
        draf: new Set(ids.filter(isDraftId).map(getPublishedId)),
        terbit: new Set(ids.filter((id) => !isDraftId(id) && !versiRilis(id))),
      });
    }

    const langganan = mentah
      .listen(`*[_type in $tipe]`, params, {
        includeResult: false,
        visibility: "query",
        // "welcome" juga datang setelah sambungan pulih, jadi yang terlewat ikut termuat.
        events: ["welcome", "mutation"],
      })
      .subscribe({
        next: (e) => {
          if (e.type === "welcome") return void muat();
          if (e.type !== "mutation" || versiRilis(e.documentId)) return;
          const id = getPublishedId(e.documentId);
          const kunci = isDraftId(e.documentId) ? "draf" : "terbit";
          const kumpulan = new Set(keadaan[kunci]);
          if (e.transition === "disappear") kumpulan.delete(id);
          else kumpulan.add(id);
          ubah({ [kunci]: kumpulan });
          if (kunci === "draf") return;

          antre.add(id);
          ubahTahap([id], "mengirim");
          clearTimeout(jeda);
          jeda = setTimeout(() => {
            const ids = [...antre];
            antre = new Set();
            void kirimKeSitus(ids);
          }, JEDA_MS);
        },
        error: () => {},
      });
    return () => {
      clearTimeout(jeda);
      langganan.unsubscribe();
    };
  }, [client]);

  return props.renderDefault(props);
}
