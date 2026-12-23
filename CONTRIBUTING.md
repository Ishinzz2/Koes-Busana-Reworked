# Panduan Kontribusi

## Prinsip

- Gunakan Bahasa Indonesia pada dokumentasi, deskripsi PR, dan komunikasi proyek.
- Terapkan clean code: nama bermakna, fungsi satu tanggung jawab, DRY, tanpa angka ajaib, format konsisten.
- Jaga perubahan fokus dan mudah direview.

## Branch

Dilarang bekerja atau commit langsung ke `main`. Buat branch baru untuk setiap tugas.

Pola: `feat/*`, `fix/*`, `docs/*`, `chore/*`, `refactor/*`, `test/*`.

## Commit

Gunakan Conventional Commits dengan ringkasan singkat berbahasa Indonesia:

- `feat: tambah filter kategori katalog`
- `fix: perbaiki validasi ukuran pesanan`
- `docs: lengkapi panduan deployment`
- `refactor: pisahkan layanan data produk`
- `chore: perbarui dependensi utama`
- `test: tambah pengujian skema produk`

Satu commit mewakili satu perubahan logis. Hindari commit kosmetik berulang, garbage commit, dan pesan bertele-tele. Body commit hanya bila konteks tambahan diperlukan.

## Sebelum Pull Request

1. Jalankan `npm run check` (lint, tipe, dan tes).
2. Jalankan `npm run tes-browser` untuk perubahan pada pemesanan, pembayaran, atau pengaturan (sudah termasuk build).
3. Periksa diff dan pastikan tidak ada rahasia atau file hasil build.
4. Perbarui README dan `.env.example` bila perilaku/konfigurasi berubah.

## Pull Request

Satu PR untuk satu tujuan. Jelaskan konteks, perubahan, cara uji, dan risiko. Sertakan tangkapan layar untuk perubahan UI bila relevan. Minimal satu reviewer harus menyetujui sebelum merge.
