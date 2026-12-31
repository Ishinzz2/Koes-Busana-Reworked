# Koes Busana

Situs katalog, pemesanan, dan pembayaran untuk penjahit Koes Busana di Ciledug, Kota Tangerang.

- **Pelanggan**: katalog, wishlist, profil ukuran, pemesanan beberapa produk sekaligus, desain custom dari foto referensi, seragam dengan jumlah per ukuran, pembayaran QRIS, GoPay, atau transfer bank, pantauan produksi, revisi, dan invoice.
- **Admin**: target selesai, harga model konsultasi, bahan per produk, verifikasi bukti transfer, status produksi, serah terima, stok bahan, dan deadline.

Dibangun dengan Next.js 16, React 19, TypeScript 6, Tailwind CSS 4, dan Sanity 7, untuk dijalankan di Vercel.

## Menjalankan di komputer sendiri

Butuh Node.js 22.21 atau lebih baru (versi yang dipakai tim tercatat di `.nvmrc`). Tidak perlu akun layanan apa pun.

```bash
npm install
npm run setup
npm run dev
```

`npm run setup` memeriksa versi Node.js, memasang dependensi, dan membuat `.env.local`. Aman dijalankan ulang, misalnya setelah `git pull`. Untuk memaksa pasang ulang dependensi: `npm run setup -- --pasang-ulang`.

Buka <http://localhost:3000>. Tanpa Project ID Sanity, situs berjalan dalam **mode lokal**:

- Data disimpan di folder `.data/` dan diisi dari `data/contoh.ts`. Hapus folder itu untuk mulai dari awal.
- QRIS dan GoPay memakai halaman simulasi. Tidak ada uang yang berpindah.
- Email tidak dikirim, isinya tampil di terminal.
- Akun contoh untuk admin dan pelanggan ada di `AKUN_CONTOH` pada `data/contoh.ts`. Akun ini tidak pernah dikirim ke Sanity.

## Perintah

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Server pengembangan |
| `npm run build` lalu `npm start` | Build dan server produksi |
| `npm run check` | Lint, pemeriksaan tipe, dan tes |
| `npm run tes-browser` | Tes alur pesanan di browser sungguhan (lihat di bawah) |
| `npm run setup` | Memasang dependensi dan menyiapkan `.env.local` |
| `npm run seed` | Mengisi katalog dan bahan awal ke Sanity |
| `npm run buat-admin` | Membuat akun admin di Sanity |
| `npm install` | Install semua dependencies website |

### Tes browser

`npm run tes-browser` membangun situs dalam mode lokal, lalu menjalankan alur pesan, DP, pelunasan, pengembalian dana, dan pengaturan. Datanya terpisah di `.data/tes-browser`, dan isi `.env.local` diabaikan, jadi Sanity asli tidak tersentuh. Sebelum pertama kali, pasang browsernya dengan `npx playwright install chromium`. Bila Chrome atau Edge sudah ada, bisa juga mengisi `KOES_BROWSER_UJI` dengan `chrome` atau `msedge`.

Folder `.next` sesudahnya berisi build mode lokal. Jalankan `npm run build` lagi sebelum `npm start`.

## Alur pesanan

1. Pelanggan memesan. Tagihan langsung terbit sesuai harga katalog (belum termasuk ongkos kirim), lalu harga terkunci.
2. Admin mendapat email pesanan baru dan mengatur target selesai dalam 48 jam. Pesanan yang belum ditangani lewat batas itu dibatalkan otomatis (lihat di bawah). Khusus model berharga konsultasi, admin menetapkan harga dulu sebelum pelanggan membayar. Desain custom dari `/desain-custom` mengikuti alur yang sama.
3. Pelanggan membayar DP 50% atau langsung penuh.
   - QRIS dan GoPay terverifikasi otomatis lewat Midtrans.
   - Transfer bank: pelanggan mengunggah bukti, admin menerima atau menolak dengan alasan.
   - Tunai dicatat admin.
4. Produksi berjalan: dipotong, dijahit, finishing, siap diambil. Kain baru bisa dipotong setelah DP diterima, dan stok bahan berkurang otomatis.
5. Setelah lunas, admin mencatat serah terima atau nomor resi.

Angka 50% dan 48 jam di atas adalah bawaan dan bisa diubah admin.

### Pengaturan toko

Admin mengubah alamat, jam buka, WhatsApp, rekening, persentase DP, batas waktu, email penerima kabar, dan angka dasar ukuran di `/admin/pengaturan`. Isian yang belum pernah disimpan memakai variabel environment, lalu bawaan di kode (`lib/pengaturan.ts`).

Perubahan hanya berlaku untuk pesanan dan pembayaran baru. Persentase DP tersimpan di invoice, batas bayar di pembayaran, dan batas penanganan di pesanan.

### Pembatalan otomatis dan pengingat

Setiap pesanan pelanggan menyimpan `batasTanganiAt`, 48 jam setelah dibuat (disimpan UTC, ditampilkan WIB). Pesanan dianggap ditangani begitu admin menyimpan target, menetapkan harga, memeriksa bukti bayar, mencatat tunai atau ukuran, atau mengubah status. Pembayaran QRIS dan GoPay yang masuk otomatis tidak dihitung.

Admin diingatkan lewat email sekali, 12 jam sebelum batas. Kabar admin dikirim ke alamat di pengaturan toko, atau ke semua akun admin bila kosong.

Batas diterapkan setiap kali halaman pesanan atau panel admin dibuka, dan oleh `/api/cron/outbox`. Vercel paket Hobby hanya mengizinkan cron harian (08.00 WIB), jadi pemanggilan tiap jam dilakukan GitHub Actions (lihat [Pemeriksaan tiap jam](#4-pemeriksaan-tiap-jam)). Pesanan dari sebelum aturan ini ada tidak punya batas dan tidak pernah dibatalkan otomatis.

### Pengembalian dana

Uang dari pesanan batal dan kelebihan bayar tampil di Ringkasan sampai dicatat kembali. Admin mengirim uangnya lewat bank, tunai, atau dasbor Midtrans, lalu mengisi jumlah, tanggal, dan nomor referensi atau foto bukti di halaman pesanan. Sistem ini hanya mencatat, tidak memindahkan uang. Pelanggan mendapat email, dan laporan mengurangi kas masuk.

### Ukuran badan wajib

Titik ukur yang wajib diisi mengikuti `kelompokUkuran` produk, diatur di Studio. Daftarnya ada di `lib/ukuran.ts`. Produk lama tanpa isian ini ditebak dari jenis busananya.

Pilihan filter jenis baju di katalog dan di form desain custom berasal dari `lib/jenis.ts`. Isian `jenis` produk harus sama dengan salah satu nama di sana supaya produknya muncul di filter. Pilihan warna ada di `lib/warna.ts` dan rentang harga di `lib/saringan.ts`.

## Menyiapkan produksi

Semua variabel dijelaskan di `.env.example`. Di Vercel, isi lewat **Settings → Environment Variables**.

### 1. Sanity

1. Buat project di <https://www.sanity.io/manage>, lalu salin Project ID ke `NEXT_PUBLIC_SANITY_PROJECT_ID`.
2. Di **API → Tokens**, buat token dengan izin Editor untuk `SANITY_API_WRITE_TOKEN`.
3. Di **API → CORS origins**, tambahkan `http://localhost:3000` dan alamat situs, dengan kredensial diizinkan.
4. Jalankan `npm run seed`, lalu `npm run buat-admin`.
5. Kelola katalog di `/studio`. Halaman `/admin/produk` menampilkan datanya saja, dengan tombol yang membuka isian terkait di Studio. Video dan gambar latar beranda ada di **Foto dan video beranda**. Data lain (pesanan per tahap, stok, keuangan, akun) bisa dilihat di sana, tetapi hanya bisa diubah lewat `/admin`.

Dokumen pelanggan memakai ID berawalan `privat.`, yang tidak bisa dibaca tanpa token walaupun dataset publik.

### 2. Midtrans

1. Ambil Server Key **Sandbox** dan isi `MIDTRANS_SERVER_KEY`.
2. Pastikan QRIS dan GoPay aktif di akun Midtrans.
3. Isi Payment Notification URL dengan `https://alamat-situs/api/pembayaran/midtrans`.
4. Uji satu pembayaran sandbox sampai selesai sebelum memakai kunci produksi dan `MIDTRANS_IS_PRODUCTION=true`.

### 3. Vercel

1. Impor repositori. Pilih versi Node.js di pengaturan project sesuai `engines`.
2. Buat Blob store dengan akses **private** untuk bukti transfer.
3. Isi `AUTH_SECRET`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`, data toko, dan rekening.
   Untuk email, jalankan `npm run atur-email` (lihat [Email](#5-email)).
4. Opsional: isi Upstash Redis agar semua pembatas permintaan dihitung bersama dan lebih cepat.

### 4. Pemeriksaan tiap jam

`.github/workflows/tiap-jam.yml` memanggil `/api/cron/outbox` setiap jam untuk pembatalan, pengingat, dan email tertunda. Di GitHub, buka **Settings → Secrets and variables → Actions**:

1. Tab **Variables**: `SITE_URL`, alamat situs.
2. Tab **Secrets**: `CRON_SECRET`, sama persis dengan di Vercel.

Jadwal hanya berjalan dari branch `main`, dan GitHub bisa terlambat beberapa menit. Selama `SITE_URL` kosong, pekerjaannya dilewati. Penjadwal lain juga bisa dipakai asal mengirim header `Authorization: Bearer <CRON_SECRET>`; pemanggilan berulang aman.

### 5. Email

Website mengirim email lewat akun Gmail toko, tanpa perlu domain:

1. Aktifkan [verifikasi dua langkah](https://myaccount.google.com/signinoptions/twosv) di akun Gmail itu.
2. Buat [sandi aplikasi](https://myaccount.google.com/apppasswords).
3. Jalankan `npm run atur-email`. Skrip mencoba masuk, mengirim email uji, lalu menyimpan nilainya di `.env.local` dan Vercel.

Email yang gagal dicoba lagi sampai lima kali. Jumlah terkirim, menunggu, dan gagal tampil di `/admin/pengaturan`, lengkap dengan tombol email uji. Resend bisa menggantikan Gmail setelah punya domain (lihat `.env.example`).

### 6. Cadangan dan keamanan

- **Cadangan otomatis:** `/api/cron/cadangan` menyalin database tiap hari ke Vercel Blob privat dan menyimpan 14 hari terakhir. Butuh Blob store (langkah 3).
- **Cadangan manual:** `npm run cadangkan` menyimpan data dan foto ke `.data/`. Pulihkan ke database kosong dengan `npm run cadangkan -- --pulihkan <folder>`; tambahkan `--uji` untuk mencoba tanpa menulis.
- **Pemberitahuan gangguan:** galat di website produksi dikirim ke email admin, sekali sehari untuk tiap jenis.
- **Ponsel 2FA hilang:** jalankan `npm run buat-admin` dengan email admin itu untuk mematikan verifikasi dua langkah.
- Batas percobaan masuk disimpan di database, jadi berlaku di semua server. Upstash hanya mempercepatnya.
- Sesi admin berlaku paling lama 12 jam.

Variabel `NEXT_PUBLIC_*` dibaca saat build, jadi deploy ulang setelah mengubahnya.

## Struktur

| Folder | Isi |
| --- | --- |
| `app/(situs)` | Halaman publik dan akun pelanggan |
| `app/admin` | Panel operasional |
| `app/api` | Route API, webhook Midtrans, dan cron |
| `components` | Komponen: `ui` dasar, lalu `situs`, `pesanan`, `akun`, `admin` |
| `lib` | Aturan bisnis: status, tagihan, pembayaran, sesi |
| `sanity` | Skema, klien, dan penyimpanan mode lokal |
| `data` | Data contoh |
| `test` | Tes aturan bisnis |
| `e2e` | Tes browser |

Cara berkontribusi dan aturan commit ada di [CONTRIBUTING.md](CONTRIBUTING.md).
