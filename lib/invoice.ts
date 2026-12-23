import "server-only";
import { defineQuery } from "next-sanity";
import { sanityServerClient } from "@/sanity/lib/server";
import { idAlokasi, idInvoice, rujuk } from "@/lib/kunci";
import { statusBayarDari } from "@/lib/tagihan";
import type { JenisBayar, Tagihan } from "@/lib/tipe";

/**
 * Invoice, payment, dan paymentAllocation selalu berubah dalam satu transaksi
 * dengan `ifRevisionId`. Bila dua verifikasi terjadi bersamaan, yang kalah
 * gagal lalu diulang dengan angka terbaru, jadi saldo tidak pernah dobel.
 */

export type Invoice = Tagihan & { _id: string; _rev: string };

const invoiceQuery = defineQuery(`
  *[_type == "invoice" && _id == $id][0] {
    _id, _rev, nomorInvoice, totalTagihan, "dpPersen": coalesce(dpPersen, 50), jumlahDP,
    jumlahDibayar, "jumlahDikembalikan": coalesce(jumlahDikembalikan, 0), sisaTagihan, statusBayar
  }
`);

const jumlahValidQuery = defineQuery(`
  *[_type == "payment" && order._ref == $orderId
    && statusVerifikasi == "valid" && _id != $kecuali].jumlah
`);

export async function ambilInvoice(orderId: string): Promise<Invoice | null> {
  return sanityServerClient.fetch<Invoice | null>(invoiceQuery, { id: idInvoice(orderId) });
}

export type HasilVerifikasi =
  | { ok: true; invoice: Invoice }
  | { ok: false; error: string };

export async function terapkanVerifikasi(input: {
  paymentId: string;
  orderId: string;
  jenis: JenisBayar;
  jumlah: number;
  status: "valid" | "ditolak" | "kedaluwarsa";
  alasan?: string | null;
  catatan?: string | null;
  adminId?: string | null;
}): Promise<HasilVerifikasi> {
  let galatTerakhir: unknown = null;

  for (let percobaan = 0; percobaan < 3; percobaan++) {
    const invoice = await ambilInvoice(input.orderId);
    if (!invoice) return { ok: false, error: "Invoice belum dibuat untuk pesanan ini" };

    const lain = await sanityServerClient.fetch<(number | null)[]>(jumlahValidQuery, {
      orderId: input.orderId,
      kecuali: input.paymentId,
    });
    const dibayar =
      lain.reduce<number>((total, n) => total + (n ?? 0), 0) +
      (input.status === "valid" ? input.jumlah : 0);
    // Uang yang sudah dikembalikan tidak lagi menutup tagihan.
    const dipegang = dibayar - invoice.jumlahDikembalikan;
    const statusBayar = statusBayarDari(invoice.totalTagihan, dipegang, invoice.jumlahDP);
    const sisaTagihan = Math.min(invoice.totalTagihan, Math.max(0, invoice.totalTagihan - dipegang));
    const sekarang = new Date().toISOString();

    const tx = sanityServerClient.transaction();
    tx.patch(input.paymentId, (p) =>
      p.set({
        statusVerifikasi: input.status,
        diverifikasiAt: sekarang,
        ...(input.alasan ? { alasanTolak: input.alasan } : {}),
        ...(input.catatan ? { catatanVerifikasi: input.catatan } : {}),
        ...(input.adminId ? { diverifikasiOleh: rujuk(input.adminId) } : {}),
      })
    );
    tx.patch(invoice._id, (p) =>
      p.ifRevisionId(invoice._rev).set({
        jumlahDibayar: dibayar,
        sisaTagihan,
        statusBayar,
        updatedAt: sekarang,
      })
    );
    if (input.status === "valid") {
      tx.createOrReplace({
        _id: idAlokasi(input.paymentId),
        _type: "paymentAllocation",
        payment: rujuk(input.paymentId),
        invoice: rujuk(invoice._id),
        komponen: input.jenis,
        jumlah: input.jumlah,
        createdAt: sekarang,
      });
    } else {
      tx.delete(idAlokasi(input.paymentId));
    }
    // Verifikasi oleh admin (transfer, tunai) dihitung sebagai menangani pesanan;
    // QRIS dan GoPay yang terverifikasi otomatis tidak.
    tx.patch(input.orderId, (p) =>
      (input.adminId ? p.setIfMissing({ ditanganiAt: sekarang }) : p).set({ statusPembayaran: statusBayar })
    );

    try {
      await tx.commit();
      return {
        ok: true,
        invoice: { ...invoice, jumlahDibayar: dibayar, sisaTagihan, statusBayar },
      };
    } catch (galat) {
      galatTerakhir = galat;
    }
  }

  return {
    ok: false,
    error: `Gagal memperbarui tagihan: ${
      galatTerakhir instanceof Error ? galatTerakhir.message : "konflik bersamaan"
    }`,
  };
}
