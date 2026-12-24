"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { MAKS_GAMBAR_REVISI, MAKS_TOTAL_REVISI, TIPE_BUKTI, galatBerkas } from "@/lib/bukti";

type Gambar = { kunci: string; berkas: File; pratinjau: string; catatan: string };

/** Foto ponsel sering di atas 4 MB; diperkecil di browser supaya muat batas unggah. */
async function perkecil(berkas: File): Promise<File> {
  if (berkas.size <= 600_000) return berkas;
  try {
    const bitmap = await createImageBitmap(berkas);
    const skala = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const kanvas = document.createElement("canvas");
    kanvas.width = Math.round(bitmap.width * skala);
    kanvas.height = Math.round(bitmap.height * skala);
    kanvas.getContext("2d")?.drawImage(bitmap, 0, 0, kanvas.width, kanvas.height);
    const blob = await new Promise<Blob | null>((r) => kanvas.toBlob(r, "image/jpeg", 0.82));
    return blob && blob.size < berkas.size
      ? new File([blob], berkas.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" })
      : berkas;
  } catch {
    return berkas;
  }
}

/** Foto yang dipilih pelanggan beserta catatannya, untuk revisi dan desain custom. */
export function useGambar(setGalat: (galat: string | null) => void) {
  const [gambar, setGambar] = useState<Gambar[]>([]);

  // Lepaskan pratinjau dari memori saat dihapus atau form ditutup.
  const pratinjauAktif = useRef<string[]>([]);
  useEffect(() => {
    pratinjauAktif.current = gambar.map((g) => g.pratinjau);
  }, [gambar]);
  useEffect(() => () => pratinjauAktif.current.forEach((u) => URL.revokeObjectURL(u)), []);

  async function tambah(daftar: FileList | null) {
    if (!daftar) return;
    setGalat(null);
    const sisaSlot = MAKS_GAMBAR_REVISI - gambar.length;
    const dipilih = Array.from(daftar).slice(0, Math.max(0, sisaSlot));
    if (daftar.length > sisaSlot) setGalat(`Maksimal ${MAKS_GAMBAR_REVISI} foto.`);
    const baru: Gambar[] = [];
    for (const asli of dipilih) {
      const berkas = await perkecil(asli);
      const salah = galatBerkas(berkas);
      if (salah) {
        setGalat(`${asli.name}: ${salah}`);
        continue;
      }
      baru.push({ kunci: crypto.randomUUID(), berkas, pratinjau: URL.createObjectURL(berkas), catatan: "" });
    }
    setGambar((g) => [...g, ...baru]);
  }

  function hapus(kunci: string) {
    setGambar((g) => {
      const target = g.find((x) => x.kunci === kunci);
      if (target) URL.revokeObjectURL(target.pratinjau);
      return g.filter((x) => x.kunci !== kunci);
    });
  }

  const ubahCatatan = (kunci: string, catatan: string) =>
    setGambar((g) => g.map((x) => (x.kunci === kunci ? { ...x, catatan } : x)));

  function terlaluBesar() {
    if (gambar.reduce((n, g) => n + g.berkas.size, 0) <= MAKS_TOTAL_REVISI) return false;
    setGalat("Total ukuran foto terlalu besar. Kurangi jumlah foto atau kirim sisanya lewat WhatsApp.");
    return true;
  }

  function isiForm(form: FormData) {
    for (const g of gambar) {
      form.append("gambar", g.berkas);
      form.append("catatanGambar", g.catatan.trim());
    }
  }

  function kosongkan() {
    gambar.forEach((g) => URL.revokeObjectURL(g.pratinjau));
    setGambar([]);
  }

  return { gambar, tambah, hapus, ubahCatatan, terlaluBesar, isiForm, kosongkan };
}

export function PilihGambar({
  unggahan: { gambar, tambah, hapus, ubahCatatan },
  contohCatatan,
}: {
  unggahan: ReturnType<typeof useGambar>;
  contohCatatan: string;
}) {
  return (
    <>
      {gambar.length > 0 && (
        <ul className="grid gap-3">
          {gambar.map((g, i) => (
            <li key={g.kunci} className="flex gap-3 rounded-kartu border border-line bg-white p-3">
              {/* Berkas lokal milik pengguna, tidak perlu dioptimalkan next/image. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.pratinjau} alt={`Foto ${i + 1}`} className="size-20 shrink-0 rounded-tombol object-cover" />
              <div className="grid min-w-0 flex-1 gap-1">
                <label htmlFor={`catatan-${g.kunci}`} className="text-xs font-semibold">
                  Catatan foto {i + 1}
                </label>
                <textarea
                  id={`catatan-${g.kunci}`}
                  rows={2}
                  maxLength={300}
                  placeholder={contohCatatan}
                  value={g.catatan}
                  onChange={(e) => ubahCatatan(g.kunci, e.target.value)}
                  className="w-full rounded-tombol border border-line-strong bg-white px-3 py-2 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() => hapus(g.kunci)}
                aria-label={`Hapus foto ${i + 1}`}
                className="grid size-9 shrink-0 place-items-center rounded-tombol hover:bg-linen"
              >
                <X aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {gambar.length < MAKS_GAMBAR_REVISI && (
        <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-tombol border border-dashed border-line-strong bg-white px-4 text-sm font-semibold hover:border-ink">
          <ImagePlus aria-hidden className="size-4" />
          Tambah foto
          <input
            type="file"
            multiple
            accept={TIPE_BUKTI.join(",")}
            className="sr-only"
            onChange={(e) => {
              tambah(e.target.files);
              // Foto yang sama bisa dipilih lagi setelah dihapus.
              e.target.value = "";
            }}
          />
        </label>
      )}
      <p className="text-xs text-muted">
        PNG, JPG, atau WebP. Foto besar diperkecil otomatis. Hanya kamu dan admin yang bisa melihatnya.
      </p>
    </>
  );
}
