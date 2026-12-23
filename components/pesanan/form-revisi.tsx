"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Pesan } from "@/components/ui/halaman";
import { Area } from "@/components/ui/isian";
import { Tombol, TombolLuar } from "@/components/ui/tombol";
import { MAKS_GAMBAR_REVISI, MAKS_TOTAL_REVISI, TIPE_BUKTI, galatBerkas } from "@/lib/bukti";
import { kirim, useAksi } from "@/lib/klien";
import { usePengaturan } from "@/components/situs/pengaturan";
import { waLink } from "@/lib/site";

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

export function FormRevisi({ orderId, nomorPesanan }: { orderId: string; nomorPesanan: string }) {
  const { whatsapp } = usePengaturan();
  const router = useRouter();
  const { memuat, galat, setGalat, jalankan } = useAksi();
  const [buka, setBuka] = useState(false);
  const [deskripsi, setDeskripsi] = useState("");
  const [gambar, setGambar] = useState<Gambar[]>([]);
  const masukan = useRef<HTMLInputElement>(null);

  // Lepaskan pratinjau dari memori saat dihapus atau form ditutup.
  const pratinjauAktif = useRef<string[]>([]);
  useEffect(() => {
    pratinjauAktif.current = gambar.map((g) => g.pratinjau);
  }, [gambar]);
  useEffect(() => () => pratinjauAktif.current.forEach((u) => URL.revokeObjectURL(u)), []);

  async function tambah(daftar: FileList | null) {
    if (!daftar) return;
    const sisaSlot = MAKS_GAMBAR_REVISI - gambar.length;
    const dipilih = Array.from(daftar).slice(0, Math.max(0, sisaSlot));
    if (daftar.length > sisaSlot) setGalat(`Maksimal ${MAKS_GAMBAR_REVISI} foto per pengajuan.`);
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
    if (masukan.current) masukan.current.value = "";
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

  const pesanWa = [
    `Halo Koes Busana, saya ingin mengajukan revisi untuk pesanan ${nomorPesanan}.`,
    deskripsi.trim() && `\n${deskripsi.trim()}`,
    gambar.length > 0 &&
      `\nSaya lampirkan ${gambar.length} foto di chat ini:` +
        gambar.map((g, i) => `\n${i + 1}. ${g.catatan.trim() || "(tanpa catatan)"}`).join(""),
  ]
    .filter(Boolean)
    .join("\n");

  function kirimRevisi(e: React.FormEvent) {
    e.preventDefault();
    const total = gambar.reduce((n, g) => n + g.berkas.size, 0);
    if (total > MAKS_TOTAL_REVISI) {
      setGalat("Total ukuran foto terlalu besar. Kurangi jumlah foto atau kirim sisanya lewat WhatsApp.");
      return;
    }
    jalankan(async () => {
      let isi: FormData | { deskripsi: string } = { deskripsi };
      if (gambar.length > 0) {
        const form = new FormData();
        form.set("deskripsi", deskripsi);
        for (const g of gambar) {
          form.append("gambar", g.berkas);
          form.append("catatanGambar", g.catatan.trim());
        }
        isi = form;
      }
      await kirim(`/api/pesanan/${orderId}/revisi`, isi);
      gambar.forEach((g) => URL.revokeObjectURL(g.pratinjau));
      setGambar([]);
      setDeskripsi("");
      setBuka(false);
      router.refresh();
    });
  }

  return (
    <>
      <Tombol varian="garis" onClick={() => setBuka(true)}>
        Ajukan revisi
      </Tombol>
      <Dialog buka={buka} onTutup={() => setBuka(false)} judul="Ajukan revisi">
        <form className="grid gap-5" onSubmit={kirimRevisi}>
          <Area
            label="Apa yang perlu diubah?"
            bantuan="Sebutkan produk dan ukurannya. Kami mengabari bila ada perubahan biaya."
            placeholder="Misalnya lengan kemeja dipendekkan 2 cm"
            minLength={5}
            maxLength={1000}
            required
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
          />

          <fieldset className="grid gap-3">
            <legend className="mb-1 text-sm font-semibold">
              Foto pendukung <span className="font-normal text-muted">(opsional, maksimal {MAKS_GAMBAR_REVISI})</span>
            </legend>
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
                        placeholder="Misalnya bagian yang dilingkari terlalu sempit"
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
                  ref={masukan}
                  type="file"
                  multiple
                  accept={TIPE_BUKTI.join(",")}
                  className="sr-only"
                  onChange={(e) => tambah(e.target.files)}
                />
              </label>
            )}
            <p className="text-xs text-muted">
              PNG, JPG, atau WebP. Foto besar diperkecil otomatis. Hanya kamu dan admin yang bisa melihatnya.
            </p>
          </fieldset>

          {galat && <Pesan nada="galat">{galat}</Pesan>}
          <div className="grid gap-2 sm:grid-cols-2">
            <Tombol type="submit" memuat={memuat}>
              Kirim revisi
            </Tombol>
            {whatsapp && (
              <TombolLuar href={waLink(whatsapp, pesanWa)} varian="garis">
                Ajukan lewat WhatsApp
              </TombolLuar>
            )}
          </div>
          {whatsapp && gambar.length > 0 && (
            <p className="-mt-2 text-xs text-muted">
              Lewat WhatsApp, foto perlu dilampirkan lagi di chat. Catatan tiap foto sudah ikut di pesan.
            </p>
          )}
        </form>
      </Dialog>
    </>
  );
}
