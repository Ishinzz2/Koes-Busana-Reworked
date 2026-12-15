import { createClient } from "@sanity/client";

/** Klien tulis untuk skrip. Berhenti dengan pesan jelas bila belum diatur. */
export function klienTulis() {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim();
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || "production";
  const token = process.env.SANITY_API_WRITE_TOKEN?.trim();
  if (!projectId || !token) {
    console.error(
      "Isi NEXT_PUBLIC_SANITY_PROJECT_ID dan SANITY_API_WRITE_TOKEN di .env.local dulu.\n" +
        "Tanpa Sanity, situs memakai data contoh dan skrip ini tidak diperlukan."
    );
    process.exit(1);
  }
  console.log(`Project ${projectId}, dataset ${dataset}`);
  return createClient({ projectId, dataset, token, apiVersion: "2026-11-06", useCdn: false });
}
