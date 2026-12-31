/** Alamat halaman dari nama, misalnya "Kebaya Kutu Baru" menjadi "kebaya-kutu-baru". */
export const buatSlug = (nama: string) =>
  nama
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/^-+|-+$/g, "");

/** Tambah angka bila alamatnya sudah dipakai data lain. */
export function slugUnik(dasar: string, terpakai: string[]): string {
  if (!terpakai.includes(dasar)) return dasar;
  let n = 2;
  while (terpakai.includes(`${dasar}-${n}`)) n++;
  return `${dasar}-${n}`;
}
