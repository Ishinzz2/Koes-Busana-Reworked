import "server-only";
import { sanityServerClient } from "@/sanity/lib/server";
import { tanggalWib } from "@/lib/format";
import { ambilPerluDikembalikan } from "@/lib/pengembalian-server";
import type { JenisBayar, MetodeBayar, StatusBayar, StatusVerifikasi } from "@/lib/tipe";

/** Batas keras supaya panel tidak menarik seluruh riwayat sekaligus. */
export const BATAS_ADMIN = 200;
/** Pesanan dianggap mendekati target dalam sekian hari. */
export const HARI_DEADLINE = 3;

export type BarisPesanan = {
  _id: string;
  nomorPesanan: string;
  tanggalPesan: string;
  batasTanganiAt?: string | null;
  ditanganiAt?: string | null;
  deadline?: string | null;
  status: string;
  statusPembayaran: StatusBayar;
  namaPemesan: string;
  noWhatsapp: string;
  total: number;
};

const kolomPesanan = `
  _id, nomorPesanan, tanggalPesan, batasTanganiAt, ditanganiAt, deadline, status, statusPembayaran,
  namaPemesan, noWhatsapp, "total": coalesce(totalHarga, 0) + coalesce(ongkir, 0)
`;

const AKTIF = `_type == "order" && !(status in ["selesai", "dibatalkan"])`;

export async function ambilDaftarPesanan(status: string | null): Promise<BarisPesanan[]> {
  return sanityServerClient.fetch<BarisPesanan[]>(
    `*[_type == "order" && ($status == null || status == $status)]
      | order(tanggalPesan desc) [0...${BATAS_ADMIN}] {${kolomPesanan}}`,
    { status }
  );
}

export type BarisPembayaran = {
  _id: string;
  jenis: JenisBayar;
  metode: MetodeBayar;
  jumlah: number;
  statusVerifikasi: StatusVerifikasi;
  dibayarAt: string;
  adaBukti: boolean;
  catatanPelanggan?: string | null;
  nomorPesanan: string;
  namaPemesan: string;
  namaAkun?: string | null;
};

export async function ambilDaftarPembayaran(): Promise<BarisPembayaran[]> {
  return sanityServerClient.fetch<BarisPembayaran[]>(
    `*[_type == "payment"] | order(dibayarAt desc) [0...${BATAS_ADMIN}] {
      _id, jenis, metode, jumlah, statusVerifikasi, dibayarAt, catatanPelanggan,
      "adaBukti": defined(buktiKunci),
      "nomorPesanan": order->nomorPesanan, "namaPemesan": order->namaPemesan,
      "namaAkun": order->user->name
    }`
  );
}

export type Bahan = {
  _id: string;
  nama: string;
  warna: string;
  satuan: string;
  stokSaatIni: number;
  batasMinimum: number;
  hargaPerSatuan: number;
};

export type Mutasi = {
  _id: string;
  jenis: string;
  jumlah: number;
  catatan?: string | null;
  createdAt: string;
  bahan?: { nama: string; satuan: string } | null;
};

export async function ambilInventaris(): Promise<{ bahan: Bahan[]; mutasi: Mutasi[] }> {
  const [bahan, mutasi] = await Promise.all([
    ambilBahan(),
    sanityServerClient.fetch<Mutasi[]>(
      `*[_type == "stockMutation"] | order(createdAt desc) [0...50] {
        _id, jenis, jumlah, catatan, createdAt, "bahan": material->{nama, satuan}
      }`
    ),
  ]);
  return { bahan, mutasi };
}

async function ambilBahan(): Promise<Bahan[]> {
  return sanityServerClient.fetch<Bahan[]>(
    `*[_type == "material"] | order(nama asc) {
      _id, nama, warna, satuan,
      "stokSaatIni": coalesce(stokSaatIni, 0), "batasMinimum": coalesce(batasMinimum, 0),
      "hargaPerSatuan": coalesce(hargaPerSatuan, 0)
    }`
  );
}

export const menipis = (b: Bahan) => b.stokSaatIni <= b.batasMinimum;

/** Pesanan aktif yang lewat target atau jatuh tempo dalam beberapa hari. */
export async function ambilDeadline(): Promise<{
  terlewat: BarisPesanan[];
  mendekat: BarisPesanan[];
}> {
  const hariIni = tanggalWib();
  const batas = tanggalWib(new Date(Date.now() + HARI_DEADLINE * 86_400_000));
  const semua = await sanityServerClient.fetch<BarisPesanan[]>(
    `*[${AKTIF} && defined(deadline) && deadline <= $batas] | order(deadline asc) {${kolomPesanan}}`,
    { batas }
  );
  return {
    terlewat: semua.filter((p) => p.deadline! < hariIni),
    mendekat: semua.filter((p) => p.deadline! >= hariIni),
  };
}

export type PesananBatalOtomatis = {
  _id: string;
  nomorPesanan: string;
  namaPemesan: string;
  dibatalkanOtomatisAt: string;
  /** Bukti transfer yang belum diputuskan. */
  bukti: number;
};

/** Pembatalan otomatis seminggu terakhir. Uangnya ada di `ambilPerluDikembalikan`. */
async function ambilBatalOtomatis(): Promise<PesananBatalOtomatis[]> {
  return sanityServerClient.fetch<PesananBatalOtomatis[]>(
    `*[_type == "order" && status == "dibatalkan" && dibatalkanOtomatisAt >= $sejak]
      | order(dibatalkanOtomatisAt desc) [0...50] {
        _id, nomorPesanan, namaPemesan, dibatalkanOtomatisAt,
        "bukti": count(*[_type == "payment" && order._ref == ^._id && statusVerifikasi == "pending"])
      }`,
    { sejak: new Date(Date.now() - 7 * 86_400_000).toISOString() }
  );
}

export async function ambilRingkasan() {
  const [aktif, pembayaran, bahan, deadline, batalOtomatis, perluDikembalikan] = await Promise.all([
    sanityServerClient.fetch<BarisPesanan[]>(
      `*[${AKTIF}] | order(tanggalPesan desc) [0...${BATAS_ADMIN}] {${kolomPesanan}}`
    ),
    ambilDaftarPembayaran(),
    ambilBahan(),
    ambilDeadline(),
    ambilBatalOtomatis(),
    ambilPerluDikembalikan(),
  ]);
  return {
    aktif,
    // QRIS dan GoPay diverifikasi Midtrans, jadi tidak masuk antrean admin.
    menunggu: pembayaran.filter(
      (p) => p.statusVerifikasi === "pending" && p.metode === "transfer"
    ),
    menipis: bahan.filter(menipis),
    deadline,
    batalOtomatis,
    perluDikembalikan,
  };
}
