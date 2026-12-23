import { revalidatePath } from "next/cache";
import { GalatApi, bacaJson, ruteAdmin, wajib } from "@/lib/api";
import { RENTANG, type IsianPengaturan } from "@/lib/pengaturan";
import { simpanPengaturan } from "@/lib/pengaturan-server";
import { KATEGORI_DASAR, KOLOM_DASAR, LABEL_DASAR, type AngkaDasar } from "@/lib/ukuran";
import { angka, email, nomorWa, objek, teks } from "@/lib/validation";

const batas = (nilai: unknown, r: { min: number; maks: number; label: string }) =>
  wajib(angka(nilai, { ...r, bulat: true }));

function bacaAngkaDasar(nilai: unknown): AngkaDasar {
  const o = wajib(objek(nilai));
  const hasil = {} as AngkaDasar;
  for (const k of KATEGORI_DASAR) {
    const kategori = wajib(objek(o[k]));
    hasil[k] = {};
    for (const u of LABEL_DASAR) {
      const baris = kategori[u];
      if (!Array.isArray(baris) || baris.length !== KOLOM_DASAR.length) {
        throw new GalatApi(400, `Lengkapi angka ukuran ${k} ${u}`);
      }
      hasil[k][u] = baris.map((n, i) =>
        wajib(angka(n, { min: 1, maks: 300, label: `${KOLOM_DASAR[i]} ${k} ${u}` }))
      );
    }
  }
  return hasil;
}

export const PUT = ruteAdmin({ gagal: "Gagal menyimpan pengaturan" }, async ({ request, user }) => {
  const o = await bacaJson(request);
  const isiTeks = (kunci: string, label: string, min: number, maks: number) =>
    wajib(teks(o[kunci], { min, maks, label }));

  const bank = {
    bankNama: isiTeks("bankNama", "Nama bank", 0, 40),
    bankNomor: isiTeks("bankNomor", "Nomor rekening", 0, 40).replace(/[\s.-]/g, ""),
    bankAtasNama: isiTeks("bankAtasNama", "Nama pemilik rekening", 0, 80),
  };
  const terisi = Object.values(bank).filter(Boolean).length;
  if (terisi > 0 && terisi < 3) {
    throw new GalatApi(400, "Isi nama bank, nomor, dan pemilik rekening sekaligus, atau kosongkan ketiganya");
  }
  if (bank.bankNomor && !/^\d{6,20}$/.test(bank.bankNomor)) {
    throw new GalatApi(400, "Nomor rekening harus 6 sampai 20 angka");
  }

  if (!Array.isArray(o.emailAdmin) || o.emailAdmin.length > 5) {
    throw new GalatApi(400, "Penerima kabar maksimal 5 email");
  }
  const isi: IsianPengaturan = {
    alamat: isiTeks("alamat", "Alamat singkat", 3, 80),
    alamatLengkap: isiTeks("alamatLengkap", "Alamat lengkap", 10, 250),
    jam: isiTeks("jam", "Jam buka", 3, 80),
    whatsapp: o.whatsapp ? wajib(nomorWa(o.whatsapp)).replace(/^0/, "62") : "",
    ...bank,
    dpPersen: batas(o.dpPersen, RENTANG.dpPersen),
    batasBayarMenit: batas(o.batasBayarMenit, RENTANG.batasBayarMenit),
    batasTanganiJam: batas(o.batasTanganiJam, RENTANG.batasTanganiJam),
    emailAdmin: [...new Set(o.emailAdmin.map((e) => wajib(email(e))))],
    angkaDasar: bacaAngkaDasar(o.angkaDasar),
  };
  await simpanPengaturan(isi, user._id);
  // Alamat, jam, dan rekening tampil di hampir semua halaman.
  revalidatePath("/", "layout");
});
