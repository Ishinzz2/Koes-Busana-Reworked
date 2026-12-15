// Menyiapkan proyek di perangkat baru dengan satu perintah: memeriksa versi
// Node.js, memasang dependensi, lalu menyiapkan .env.local. Aman dijalankan
// berulang kali: dependensi hanya dipasang bila belum ada atau sudah usang,
// dan nilai yang sudah diisi di .env.local tidak pernah ditimpa.
import { spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const akar = new URL("../", import.meta.url);
const berkas = (nama) => new URL(nama, akar);

function gagal(pesan) {
  console.error(`\n${pesan}`);
  process.exit(1);
}

// 1. Versi Node.js
const [utama, minor] = process.versions.node.split(".").map(Number);
if (utama < 22 || (utama === 22 && minor < 21)) {
  gagal(`Node.js ${process.versions.node} terlalu lama. Pasang Node.js 22.21 atau lebih baru.`);
}

// 2. Dependensi
// Dianggap lengkap hanya bila pemasangan terakhir lewat skrip ini selesai untuk
// isi package-lock.json yang sama dan paket utama benar-benar ada. Tanggal
// berkas tidak dipakai karena tidak bisa dipercaya (git, salin, ZIP).
const sidikLock = createHash("sha256").update(readFileSync(berkas("package-lock.json"))).digest("hex");
const penanda = berkas("node_modules/.koes-setup");
const paketUtama = ["next", "react", "sanity", "typescript"].map((p) => `node_modules/${p}/package.json`);
const paksa = process.argv.includes("--pasang-ulang");
const alasan = paksa
  ? "diminta lewat --pasang-ulang"
  : !existsSync(berkas("node_modules"))
    ? "folder node_modules belum ada"
    : paketUtama.some((p) => !existsSync(berkas(p)))
      ? "ada paket yang belum terpasang"
      : !existsSync(penanda) || readFileSync(penanda, "utf8").trim() !== sidikLock
        ? "package-lock.json berubah atau pemasangan sebelumnya tidak selesai"
        : null;

if (alasan) {
  console.log(`Memasang dependensi (${alasan}). Pemasangan pertama bisa memakan beberapa menit...\n`);
  // shell: true agar `npm` (npm.cmd) juga ditemukan di Windows.
  const hasil = spawnSync("npm ci --no-audit --no-fund", { stdio: "inherit", shell: true });
  if (hasil.status !== 0) gagal("Pemasangan dependensi gagal. Periksa pesan di atas lalu jalankan ulang.");
  writeFileSync(penanda, sidikLock);
} else {
  console.log("Dependensi sudah lengkap. Untuk memasang ulang: npm run setup -- --pasang-ulang");
}

// 3. .env.local
const kunciAcak = () => randomBytes(32).toString("base64url");
const tujuan = berkas(".env.local");

if (!existsSync(tujuan)) {
  const isi = readFileSync(berkas(".env.example"), "utf8").replace(
    /^(AUTH_SECRET|CRON_SECRET)=$/gm,
    (_, nama) => `${nama}=${kunciAcak()}`
  );
  writeFileSync(tujuan, isi, { mode: 0o600 });
  console.log(".env.local dibuat dengan AUTH_SECRET dan CRON_SECRET acak.");
} else {
  // Lengkapi kunci rahasia yang masih kosong atau belum ada, tanpa mengubah isian lain.
  let isi = readFileSync(tujuan, "utf8");
  const diisi = [];
  for (const nama of ["AUTH_SECRET", "CRON_SECRET"]) {
    const pola = new RegExp(`^${nama}=(.*)$`, "m");
    const ada = isi.match(pola);
    if (ada?.[1].trim()) continue;
    isi = ada
      ? isi.replace(pola, `${nama}=${kunciAcak()}`)
      : `${isi.replace(/\n*$/, "\n")}${nama}=${kunciAcak()}\n`;
    diisi.push(nama);
  }
  if (diisi.length > 0) {
    writeFileSync(tujuan, isi);
    console.log(`.env.local sudah ada. Dilengkapi: ${diisi.join(", ")}.`);
  } else {
    console.log(".env.local sudah ada dan lengkap, tidak diubah.");
  }
}

console.log("\nSiap. Jalankan `npm run dev`, lalu buka http://localhost:3000");
