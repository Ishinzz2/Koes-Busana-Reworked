import "server-only";
import { createHash } from "node:crypto";
import { idPrivat } from "@/sanity/lib/privat";

// ID deterministik untuk dokumen yang hanya boleh ada satu. Sanity tidak punya
// unique constraint, jadi keunikan dijaga lewat `_id`.

/** Bagian unik dari sebuah ID, tanpa awalan tipe. */
const ekor = (id: string) => id.split(".").pop() ?? id;

export const idUser = (email: string) =>
  idPrivat("user", createHash("sha256").update(email.trim().toLowerCase()).digest("hex"));
export const idInvoice = (orderId: string) => idPrivat("invoice", ekor(orderId));
export const idAlokasi = (paymentId: string) => idPrivat("alokasi", ekor(paymentId));
/** Satu pesanan hanya bisa dibatalkan otomatis satu kali. */
export const idBatalOtomatis = (orderId: string) => idPrivat("statusHistory", `${ekor(orderId)}-batal-otomatis`);
export const idWishlist = (userId: string) => idPrivat("wishes", ekor(userId));
export const idPenghitung = (tanggal: string) => idPrivat("orderCounter", tanggal);
export const idMutasiPesanan = (orderId: string, materialId: string) =>
  idPrivat("mutasi", `${ekor(orderId)}-${ekor(materialId)}`);

export const rujuk = (id: string) => ({ _type: "reference" as const, _ref: id });
