// Membuat akun admin, atau menjadikan akun yang sudah terdaftar sebagai admin.
import { randomInt } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { hashSandi, idUserDari } from "../data/contoh.ts";
import { klienTulis } from "./klien.mjs";

const klien = klienTulis();

let senyap = false;
const keluaran = new Writable({
  write(potongan, _, selesai) {
    if (!senyap) process.stdout.write(potongan);
    selesai();
  },
});
const tanya = createInterface({ input: process.stdin, output: keluaran, terminal: true });

async function tanyaSandi(teks) {
  process.stdout.write(teks);
  senyap = true;
  const jawaban = await tanya.question("");
  senyap = false;
  process.stdout.write("\n");
  return jawaban;
}

/** Tanpa huruf dan angka yang mirip, supaya mudah disalin. */
function buatSandi() {
  const huruf = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const kelompok = () => Array.from({ length: 5 }, () => huruf[randomInt(huruf.length)]).join("");
  return Array.from({ length: 4 }, kelompok).join("-");
}

function gagal(pesan) {
  console.error(pesan);
  process.exit(1);
}

const email = (await tanya.question("Email admin: ")).trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) gagal("Format email tidak valid.");

const lama = await klien.fetch('*[_type == "user" && email == $email][0]{_id, name, role, twoFactorEnabled}', { email });
if (lama?.role === "admin" && lama.twoFactorEnabled) {
  const yakin = await tanya.question("Ponsel verifikasi dua langkah hilang? Matikan supaya bisa masuk lagi? (y/t) ");
  if (yakin.trim().toLowerCase() !== "y") gagal("Dibatalkan.");
  await klien
    .patch(lama._id)
    .set({ twoFactorEnabled: false })
    .unset(["totpSecret"])
    .setIfMissing({ tokenVersion: 0 })
    .inc({ tokenVersion: 1 })
    .commit();
  console.log("Verifikasi dua langkah dimatikan dan semua sesi dikeluarkan. Aktifkan lagi di /admin/keamanan.");
} else if (lama) {
  const yakin = await tanya.question(`Akun ${lama.name} sudah ada. Jadikan admin? (y/t) `);
  if (yakin.trim().toLowerCase() !== "y") gagal("Dibatalkan.");
  await klien.patch(lama._id).set({ role: "admin" }).commit();
  console.log("Akun sekarang admin.");
} else {
  const name = (await tanya.question("Nama (Enter = Koes Busana): ")).trim() || "Koes Busana";
  if (name.length < 2) gagal("Nama minimal 2 karakter.");
  const ketikan = await tanyaSandi("Kata sandi, minimal 12 karakter (Enter = dibuatkan): ");
  const sandi = ketikan || buatSandi();
  if (sandi.length < 12) gagal("Kata sandi admin minimal 12 karakter.");
  if (ketikan && (await tanyaSandi("Ulangi kata sandi: ")) !== sandi) gagal("Kata sandi tidak sama.");
  await klien.create({
    _id: idUserDari(email),
    _type: "user",
    name,
    email,
    role: "admin",
    emailVerified: true,
    passwordHash: hashSandi(sandi),
  });
  console.log(`\nMasuk dengan\n  Email      : ${email}`);
  if (!ketikan) console.log(`  Kata sandi : ${sandi}\nSimpan sekarang, kata sandi ini tidak ditampilkan lagi.`);
  console.log("Akun admin dibuat. Aktifkan verifikasi dua langkah di /admin/keamanan.");
}
tanya.close();
