"use client";

import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { bahasaIndonesia } from "./sanity/bahasa";
import { denganPenjelasan } from "./sanity/form-konten";
import { apiVersion, dataset, projectId } from "./sanity/lib/konfigurasi";
import { tipePublik } from "./sanity/lib/privat";
import { menuStudio } from "./sanity/menu";
import { PengamatKonten } from "./sanity/pengamat-konten";
import { schemaTypes } from "./sanity/schemaTypes";

export default defineConfig({
  name: "koes-busana",
  title: "Koes Busana",
  basePath: "/studio",
  projectId: projectId || "belum-diatur",
  dataset,
  plugins: [
    structureTool({ title: "Isi website", structure: menuStudio }),
    // Alat kueri untuk pengembang; tidak berguna bagi admin.
    ...(process.env.NODE_ENV === "development" ? [visionTool({ defaultApiVersion: apiVersion })] : []),
  ],
  i18n: { bundles: bahasaIndonesia },
  // Fitur tim besar yang hanya menambah tombol.
  releases: { enabled: false },
  scheduledDrafts: { enabled: false },
  tasks: { enabled: false },
  announcements: { enabled: false },
  studio: { components: { layout: PengamatKonten } },
  // Di luar katalog, Studio hanya menampilkan data: isian terkunci, tanpa tombol
  // buat, terbitkan, gandakan, atau hapus.
  document: {
    comments: { enabled: false },
    actions: (bawaan, { schemaType }) => {
      if (!tipePublik(schemaType)) return [];
      // Tampilan beranda hanya satu, jadi tidak bisa digandakan atau dihapus. Menarik
      // produk dari website cukup lewat "Dijual di website".
      const dipakai = ["publish", "discardChanges", "restore"];
      if (schemaType !== "beranda") dipakai.push("duplicate", "delete");
      return bawaan
        .filter(({ action }) => action && dipakai.includes(action))
        .map((aksi) => (aksi.action === "publish" ? denganPenjelasan(aksi) : aksi));
    },
  },
  schema: {
    types: schemaTypes.map((t) => (tipePublik(t.name) ? t : { ...t, readOnly: true })),
    templates: (bawaan) => bawaan.filter((t) => tipePublik(t.schemaType) && t.schemaType !== "beranda"),
  },
});
