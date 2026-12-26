import { useEffect } from "react";
import { getPublishedId, set, useClient, type ObjectInputProps } from "sanity";
import { buatSlug, slugUnik } from "../lib/slug";
import { apiVersion } from "./lib/konfigurasi";

const JEDA_KETIK = 700;

/**
 * Mengisi alamat halaman (slug) dari namanya, jadi admin tidak perlu tahu apa itu slug.
 * Alamat yang sudah pernah tampil di website tidak diubah supaya tautan lama tetap jalan.
 */
export function SlugOtomatis(props: ObjectInputProps) {
  const client = useClient({ apiVersion });
  const { onChange, readOnly } = props;
  const nilai = props.value as
    | { _id?: string; _type?: string; name?: string; title?: string; slug?: { current?: string } }
    | undefined;
  const id = nilai?._id;
  const tipe = nilai?._type;
  const dasar = buatSlug(nilai?.name ?? nilai?.title ?? "");
  const kini = nilai?.slug?.current;

  useEffect(() => {
    if (!id || !tipe || !dasar || readOnly) return;
    let batal = false;
    const jeda = setTimeout(async () => {
      const terbit = getPublishedId(id);
      const { lama, terpakai } = await client.fetch<{ lama: string | null; terpakai: string[] }>(
        `{ "lama": *[_id == $terbit][0].slug.current,
           "terpakai": *[_type == $tipe && defined(slug.current) && !(_id in [$terbit, "drafts." + $terbit])].slug.current }`,
        { terbit, tipe }
      );
      const baru = lama ?? slugUnik(dasar, terpakai);
      if (!batal && baru !== kini) onChange(set({ _type: "slug", current: baru }, ["slug"]));
    }, JEDA_KETIK);
    return () => {
      batal = true;
      clearTimeout(jeda);
    };
  }, [client, dasar, id, kini, onChange, readOnly, tipe]);

  return props.renderDefault(props);
}
