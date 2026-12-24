"use client";

import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { apiVersion, dataset, projectId } from "./sanity/lib/konfigurasi";
import { tipePublik } from "./sanity/lib/privat";
import { menuStudio } from "./sanity/menu";
import { schemaTypes } from "./sanity/schemaTypes";

export default defineConfig({
  name: "koes-busana",
  title: "Koes Busana",
  basePath: "/studio",
  projectId: projectId || "belum-diatur",
  dataset,
  plugins: [structureTool({ structure: menuStudio }), visionTool({ defaultApiVersion: apiVersion })],
  // Di luar katalog, Studio hanya menampilkan data: isian terkunci, tanpa tombol
  // buat, terbitkan, gandakan, atau hapus.
  document: {
    actions: (bawaan, { schemaType }) => (tipePublik(schemaType) ? bawaan : []),
  },
  schema: {
    types: schemaTypes.map((t) => (tipePublik(t.name) ? t : { ...t, readOnly: true })),
    templates: (bawaan) => bawaan.filter((t) => tipePublik(t.schemaType)),
  },
});
