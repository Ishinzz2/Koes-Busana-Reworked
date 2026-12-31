import { tautanBuatStudio } from "../lib/studio";

const LANGKAH: [string, string][] = [
  ["Tambah produk", "Buka Produk, lalu klik tanda + di atas daftar. Cukup isi tab Utama."],
  ["Ubah produk", "Buka Produk, klik produknya, lalu ubah isiannya. Semua tersimpan sendiri sebagai draf."],
  ["Tampilkan di website", "Klik tombol “Tampilkan di website” di kanan bawah. Sebelum itu, pelanggan belum melihat perubahanmu."],
  ["Berhenti menjual", "Matikan “Dijual di website”, lalu tampilkan. Produk hilang dari katalog dan bisa dinyalakan lagi."],
];

/** Halaman pertama di menu: cukup dibaca sekali oleh admin baru. */
export function PanduanStudio() {
  return (
    <div style={{ padding: "2rem", maxWidth: "36rem", lineHeight: 1.6, fontFamily: "inherit" }}>
      <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.5rem" }}>Cara pakai</h2>
      <p style={{ margin: "0 0 1.5rem", opacity: 0.75 }}>Di sini kamu mengatur isi website: produk, kategori, dan beranda.</p>
      <p style={{ margin: "0 0 1.5rem" }}>
        <a href={tautanBuatStudio("product")} style={{ color: "inherit", fontWeight: 600 }}>
          + Tambah produk baru
        </a>
      </p>
      <ol style={{ margin: 0, paddingLeft: "1.25rem", display: "grid", gap: "1rem" }}>
        {LANGKAH.map(([judul, teks]) => (
          <li key={judul}>
            <strong>{judul}</strong>
            <br />
            <span style={{ opacity: 0.85 }}>{teks}</span>
          </li>
        ))}
      </ol>
      <p style={{ margin: "1.5rem 0 0" }}>
        Pesanan, pembayaran, dan stok diatur di{" "}
        <a href="/admin" style={{ color: "inherit", fontWeight: 600 }}>
          panel admin
        </a>
        .
      </p>
    </div>
  );
}
