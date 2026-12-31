// Menghubungkan pengiriman email ke akun Gmail toko: mencoba masuk, mengirim email uji,
// lalu menyimpan nilainya di .env.local dan (bila mau) Vercel.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { fileURLToPath } from "node:url";
import nodemailer from "nodemailer";

process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));

let senyap = false;
const keluaran = new Writable({
  write(potongan, _, selesai) {
    if (!senyap) process.stdout.write(potongan);
    selesai();
  },
});
const tanya = createInterface({ input: process.stdin, output: keluaran, terminal: true });

function gagal(pesan) {
  console.error(`\n${pesan}`);
  process.exit(1);
}

console.log(`Siapkan sandi aplikasi Gmail (16 huruf, bukan sandi Gmail biasa):
  1. Aktifkan verifikasi dua langkah: https://myaccount.google.com/signinoptions/twosv
  2. Buat sandi aplikasi            : https://myaccount.google.com/apppasswords
`);
const user = (await tanya.question("Alamat Gmail toko: ")).trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user)) gagal("Format email tidak valid.");
process.stdout.write("Tempel sandi aplikasi (tidak terlihat), lalu Enter: ");
senyap = true;
const pass = (await tanya.question("")).replace(/\s/g, "");
senyap = false;
process.stdout.write("\n");
if (!/^[a-z]{16}$/i.test(pass)) gagal("Sandi aplikasi harus 16 huruf. Tidak ada yang diubah.");
const ke = (await tanya.question("Kirim email uji ke (Enter = alamat yang sama): ")).trim() || user;

const kurir = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: { user, pass },
  connectionTimeout: 15_000,
});
try {
  await kurir.sendMail({
    from: { name: "Koes Busana", address: user },
    to: ke,
    subject: "Email uji Koes Busana",
    text: "Email dari website Koes Busana sudah tersambung.",
  });
} catch (galat) {
  gagal(
    galat.code === "EAUTH"
      ? "Gmail menolak masuk. Pastikan sandi aplikasinya dibuat dari akun yang sama. Tidak ada yang diubah."
      : `Email uji gagal dikirim (${galat.code ?? "tanpa kode"}). Tidak ada yang diubah.`
  );
}
console.log("Gmail menerima email uji. Periksa kotak masuk dan folder spam.");

const nilai = { SMTP_USER: user, SMTP_PASS: pass };
let isi = existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "";
for (const [nama, v] of Object.entries(nilai)) {
  const pola = new RegExp(`^${nama}=.*$`, "m");
  isi = pola.test(isi) ? isi.replace(pola, `${nama}=${v}`) : `${isi.replace(/\n*$/, "\n")}${nama}=${v}\n`;
}
writeFileSync(".env.local", isi);
console.log("Tersimpan di .env.local.");

const jawab = await tanya.question("Simpan juga di Vercel untuk website online? (y/t) ");
tanya.close();
if (jawab.trim().toLowerCase() === "y") {
  for (const [nama, v] of Object.entries(nilai)) {
    // Lewat stdin, bukan argumen, supaya tidak terlihat di daftar proses.
    const hasil = spawnSync(`vercel env add ${nama} --environment production --sensitive --force --yes`, {
      shell: true,
      input: v,
      encoding: "utf8",
    });
    if (hasil.status !== 0) {
      gagal(`Gagal mengisi ${nama} di Vercel:\n${`${hasil.stdout}${hasil.stderr}`.replaceAll(v, "[disamarkan]")}`);
    }
    console.log(`Terisi di Vercel: ${nama}`);
  }
  console.log("Berlaku mulai deploy berikutnya.");
}
