/** Bagian di dalam satu menu; tampil sebagai deretan tab di bawah menu utama. */
type Tab = { label: string; href: string };

/**
 * Menu panel admin. Dibuat sedikit supaya mudah dipilih; halaman yang saling
 * berkaitan berbagi satu menu dan dipisah dengan tab.
 */
export const MENU_ADMIN: (Tab & { tab?: Tab[] })[] = [
  { label: "Ringkasan", href: "/admin" },
  {
    label: "Pesanan",
    href: "/admin/pesanan",
    tab: [
      { label: "Daftar pesanan", href: "/admin/pesanan" },
      { label: "Deadline", href: "/admin/deadline" },
      { label: "Pembayaran", href: "/admin/pembayaran" },
    ],
  },
  {
    label: "Produk dan stok",
    href: "/admin/produk",
    tab: [
      { label: "Produk", href: "/admin/produk" },
      { label: "Stok bahan", href: "/admin/inventaris" },
    ],
  },
  { label: "Laporan", href: "/admin/laporan" },
  {
    label: "Pengaturan",
    href: "/admin/pengaturan",
    tab: [
      { label: "Toko", href: "/admin/pengaturan" },
      { label: "Keamanan", href: "/admin/keamanan" },
    ],
  },
];

const cocok = (href: string, pathname: string) =>
  pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));

/** Menu dan tab yang sedang dibuka. */
export function menuAktif(pathname: string) {
  const menu = MENU_ADMIN.find((m) => [m, ...(m.tab ?? [])].some((t) => cocok(t.href, pathname)));
  return { menu, tab: menu?.tab?.find((t) => cocok(t.href, pathname)) };
}
