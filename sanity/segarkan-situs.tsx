import { useEffect } from "react";
import { useClient, type LayoutProps } from "sanity";
import { apiVersion } from "./lib/konfigurasi";
import { TIPE_PUBLIK } from "./lib/privat";

/** Jeda supaya beberapa perubahan beruntun cukup disegarkan sekali. */
const JEDA_MS = 1000;

/**
 * Menyegarkan situs setiap kali konten diterbitkan, ditarik, atau dihapus.
 */
export function SegarkanSitus(props: LayoutProps) {
  const client = useClient({ apiVersion });

  useEffect(() => {
    let jeda: ReturnType<typeof setTimeout> | undefined;
    const langganan = client
      .listen(
        `*[_type in $tipe && !(_id in path("drafts.**")) && !(_id in path("versions.**"))]`,
        { tipe: [...TIPE_PUBLIK] },
        { includeResult: false, visibility: "query" }
      )
      .subscribe({
        next: () => {
          clearTimeout(jeda);
          jeda = setTimeout(() => void fetch("/api/katalog/segarkan", { method: "POST" }).catch(() => {}), JEDA_MS);
        },
        // Sambungan terputus tidak mengganggu pengeditan; situs menyusul lewat cache.
        error: () => {},
      });
    return () => {
      clearTimeout(jeda);
      langganan.unsubscribe();
    };
  }, [client]);

  return props.renderDefault(props);
}
