export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim() || "";
export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || "production";

// Versi API dikunci agar perubahan perilaku selalu lewat perubahan kode.
export const apiVersion = "2026-11-06";

/**
 * Tanpa Project ID, aplikasi berjalan dalam mode lokal: data disimpan di
 * `.data/` dan diisi dari `data/contoh.ts`. Mode ini membuat proyek bisa
 * dijalankan di perangkat mana pun tanpa akun Sanity.
 */
export const modeLokal = projectId === "";
