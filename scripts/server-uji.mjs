// Server untuk tes browser (`npm run tes-browser`). Selalu memakai mode lokal dengan
// folder data sendiri, jadi tidak pernah menyentuh Sanity, Midtrans, atau email
// walaupun .env.local sudah terisi.
import { spawnSync, spawn } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const akar = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const folderData = path.join(akar, ".data", "tes-browser");
rmSync(folderData, { recursive: true, force: true });

// Next.js tidak menimpa variabel yang sudah ada walaupun kosong, jadi semua nama di
// .env.example dikosongkan di sini supaya isi .env.local diabaikan.
const kosong = Object.fromEntries(
  [...readFileSync(path.join(akar, ".env.example"), "utf8").matchAll(/^([A-Z0-9_]+)=/gm)].map((m) => [m[1], ""])
);
const env = {
  ...process.env,
  ...kosong,
  VERCEL: "",
  BLOB_STORE_ID: "",
  AUTH_SECRET: "kunci-khusus-tes-browser",
  CRON_SECRET: process.env.KOES_CRON_UJI ?? "",
  KOES_FOLDER_DATA: folderData,
};
const next = path.join(akar, "node_modules", "next", "dist", "bin", "next");
const opsi = { cwd: akar, env, stdio: "inherit" };

if (!process.env.KOES_LEWATI_BUILD) {
  const { status } = spawnSync(process.execPath, [next, "build"], opsi);
  if (status !== 0) process.exit(status ?? 1);
}
const server = spawn(process.execPath, [next, "start", "-p", process.env.KOES_PORT_UJI ?? "3100"], opsi);
server.on("exit", (kode) => process.exit(kode ?? 0));
for (const sinyal of ["SIGINT", "SIGTERM"]) process.on(sinyal, () => server.kill(sinyal));
