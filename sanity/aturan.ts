import type { CustomValidator } from "sanity";
import { periksaKonten } from "../lib/konten";

/** Validasi satu isian dari daftar yang sama dengan papan status di formulir. */
export const aturanKonten =
  (tipe: string, isian: string): CustomValidator<unknown> =>
  (_, { document }) =>
    periksaKonten(tipe, document).find((k) => k.isian === isian)?.pesan ?? true;
