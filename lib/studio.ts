// Tautan ke isian yang tepat di Sanity Studio. Modul murni.

const intent = (aksi: string, isi: Record<string, string>) =>
  `/studio/intent/${aksi}/${Object.entries(isi)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join(";")}/`;

/** Buka satu dokumen; `isian` menyorot kolomnya, misalnya "price". */
export const tautanEditStudio = (tipe: string, id: string, isian?: string) =>
  intent("edit", { id, type: tipe, ...(isian && { path: isian }) });

export const tautanBuatStudio = (tipe: string) => intent("create", { template: tipe, type: tipe });

/** ID tetap: hanya ada satu dokumen tampilan beranda. Di sini supaya server tidak ikut memuat Studio. */
export const ID_BERANDA = "beranda";
