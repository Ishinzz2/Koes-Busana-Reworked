// Menyiapkan .env.local di perangkat baru. Aman dijalankan berulang kali:
// berkas yang sudah ada tidak pernah ditimpa.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const akar = new URL("../", import.meta.url);
const tujuan = new URL(".env.local", akar);

if (existsSync(tujuan)) {
  console.log(".env.local sudah ada, tidak diubah.");
} else {
  const isi = readFileSync(new URL(".env.example", akar), "utf8").replace(
    /^(AUTH_SECRET|CRON_SECRET)=$/gm,
    (_, nama) => `${nama}=${randomBytes(32).toString("base64url")}`
  );
  writeFileSync(tujuan, isi, { mode: 0o600 });
  console.log(".env.local dibuat dengan AUTH_SECRET dan CRON_SECRET acak.");
}

console.log("Jalankan `npm run dev`, lalu buka http://localhost:3000");
