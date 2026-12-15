"use client";

import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { apiVersion, dataset, projectId } from "./sanity/lib/konfigurasi";
import { schemaTypes } from "./sanity/schemaTypes";

// Studio hanya untuk konten katalog. Data transaksi dikelola lewat panel admin
// supaya aturan status, stok, dan invoice tidak terlewati.
const TIPE_KONTEN = ["product", "category"];

export default defineConfig({
  name: "koes-busana",
  title: "Koes Busana",
  basePath: "/studio",
  projectId: projectId || "belum-diatur",
  dataset,
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title("Konten")
          .items(
            S.documentTypeListItems().filter((item) =>
              TIPE_KONTEN.includes(item.getId() ?? "")
            )
          ),
    }),
    visionTool({ defaultApiVersion: apiVersion }),
  ],
  schema: {
    types: schemaTypes,
    templates: (bawaan) => bawaan.filter((t) => TIPE_KONTEN.includes(t.schemaType)),
  },
});
