// Membuat akun admin, atau menjadikan akun yang sudah terdaftar sebagai admin.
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

function gagal(pesan) {
  console.error(pesan);
  process.exit(1);
}

const email = (await tanya.question("Email admin: ")).trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) gagal("Format email tidak valid.");

const lama = await klien.fetch('*[_type == "user" && email == $email][0]{_id, name, role}', { email });
if (lama) {
  const yakin = await tanya.question(`Akun ${lama.name} sudah ada. Jadikan admin? (y/t) `);
  if (yakin.trim().toLowerCase() !== "y") gagal("Dibatalkan.");
  await klien.patch(lama._id).set({ role: "admin" }).commit();
  console.log("Akun sekarang admin.");
} else {
  const name = (await tanya.question("Nama: ")).trim();
  if (name.length < 2) gagal("Nama minimal 2 karakter.");
  const sandi = await tanyaSandi("Kata sandi (minimal 12 karakter): ");
  if (sandi.length < 12) gagal("Kata sandi admin minimal 12 karakter.");
  if ((await tanyaSandi("Ulangi kata sandi: ")) !== sandi) gagal("Kata sandi tidak sama.");
  await klien.create({
    _id: idUserDari(email),
    _type: "user",
    name,
    email,
    role: "admin",
    emailVerified: true,
    passwordHash: hashSandi(sandi),
  });
  console.log("Akun admin dibuat. Aktifkan verifikasi dua langkah di /admin/keamanan.");
}
tanya.close();
