// Cadangan database dan foto ke .data/cadangan-<waktu>, atau pemulihannya.
//   npm run cadangkan
//   npm run cadangkan -- --pulihkan .data/cadangan-...   (hanya ke database kosong)
//   Tambahkan --uji untuk memeriksa pemulihan tanpa menulis apa pun.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { klienTulis } from "./klien.mjs";

const klien = klienTulis();
const { projectId, dataset, token, apiVersion } = klien.config();
const kepala = { Authorization: `Bearer ${token}` };
const SEMUA = 'count(*[!(_id in path("_.**"))])';
const aset = (d) => /^sanity\.(image|file)Asset$/.test(d._type);

function gagal(pesan) {
  console.error(pesan);
  process.exit(1);
}

async function cadangkan() {
  const folder = path.join(".data", `cadangan-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}`);
  const res = await fetch(`https://${projectId}.api.sanity.io/v${apiVersion.replace(/^v/, "")}/data/export/${dataset}`, {
    headers: kepala,
  });
  if (!res.ok) gagal(`Ekspor gagal (${res.status}).`);
  const dokumen = (await res.text())
    .split("\n")
    .filter(Boolean)
    .map((b) => JSON.parse(b))
    .filter((d) => !d._id.startsWith("_."));
  mkdirSync(path.join(folder, "foto"), { recursive: true });
  writeFileSync(path.join(folder, "data.ndjson"), dokumen.map((d) => JSON.stringify(d)).join("\n"));
  for (const a of dokumen.filter(aset)) {
    // dlRaw: berkas asli, bukan versi yang sudah diperkecil CDN.
    const isi = Buffer.from(await (await fetch(`${a.url}?dlRaw=true`, { headers: kepala })).arrayBuffer());
    if (isi.length !== a.size) gagal(`Foto ${a._id} tidak utuh. Coba lagi.`);
    writeFileSync(path.join(folder, "foto", `${a._id}.${a.extension}`), isi);
  }
  console.log(`${dokumen.length} data dan ${dokumen.filter(aset).length} foto tersimpan di ${folder}`);
  console.log("Isinya memuat data pelanggan. Simpan di tempat aman.");
}

async function pulihkan(folder, uji) {
  const dokumen = readFileSync(path.join(folder, "data.ndjson"), "utf8").split("\n").filter(Boolean).map((b) => JSON.parse(b));
  const ada = await klien.fetch(SEMUA, {}, { perspective: "raw" });
  if (ada > 0) gagal(`Database berisi ${ada} data. Pemulihan hanya untuk database kosong, supaya tidak menimpa apa pun.`);
  if (!uji) {
    for (const a of dokumen.filter(aset)) {
      const isi = readFileSync(path.join(folder, "foto", `${a._id}.${a.extension}`));
      const jenis = a._type === "sanity.imageAsset" ? "image" : "file";
      const hasil = await klien.assets.upload(jenis, isi, { filename: a.originalFilename });
      if (hasil._id !== a._id) gagal(`Foto ${a._id} berubah saat diunggah.`);
    }
  }
  const tx = klien.transaction();
  for (const d of dokumen) tx.createOrReplace({ ...d, _rev: undefined });
  await tx.commit({ dryRun: uji, visibility: "sync" });
  console.log(uji ? `Uji berhasil: ${dokumen.length} data bisa dipulihkan. Tidak ada yang ditulis.` : `${dokumen.length} data dipulihkan.`);
}

const i = process.argv.indexOf("--pulihkan");
if (i < 0) await cadangkan();
else if (!process.argv[i + 1]) gagal("Sebutkan folder cadangannya.");
else await pulihkan(process.argv[i + 1], process.argv.includes("--uji"));
