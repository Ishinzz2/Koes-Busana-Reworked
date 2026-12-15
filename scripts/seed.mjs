// Mengisi katalog dan bahan awal ke Sanity. Dokumen yang sudah ada dilewati,
// jadi perubahan dari Studio dan stok berjalan tidak tertimpa.
import { buatKatalogContoh } from "../data/contoh.ts";
import { klienTulis } from "./klien.mjs";

const klien = klienTulis();
const dokumen = buatKatalogContoh();
const sudahAda = new Set(
  await klien.fetch("*[_id in $ids]._id", { ids: dokumen.map((d) => d._id) })
);

const tx = klien.transaction();
for (const d of dokumen) tx.createIfNotExists(d);
await tx.commit();

console.log(`${dokumen.length - sudahAda.size} dokumen dibuat, ${sudahAda.size} sudah ada.`);
