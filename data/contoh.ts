import { createHash, randomBytes, scryptSync } from "node:crypto";

// Data contoh untuk mode lokal dan sumber isi `npm run seed`. Berkas ini juga
// dijalankan langsung oleh Node, jadi jangan memakai alias "@/" di sini.

type Dokumen = { _id: string; _type: string } & Record<string, unknown>;

const rujuk = (_ref: string) => ({ _type: "reference", _ref });

const kategori = [
  ["pria", "Pria", "Gaya simpel untuk setiap kesempatan"],
  ["wanita", "Wanita", "Tampilan elegan dan berkarakter"],
  ["anak", "Anak", "Nyaman untuk setiap aktivitas"],
  ["seragam", "Seragam", "Rapi untuk sekolah dan kerja"],
] as const;

type ProdukContoh = {
  slug: string;
  name: string;
  jenis: string;
  /** Lihat KELOMPOK_UKURAN di lib/ukuran.ts. */
  kelompokUkuran: "atasan" | "rok" | "celana" | "terusan" | "kebaya" | "setelan-celana" | "setelan-rok";
  kategori: (typeof kategori)[number][0];
  price: number;
  sizes: string[];
  bahan: string;
  description: string;
  /** Kebutuhan per potong: [bahan, jumlah]. */
  kebutuhan: [keyof typeof bahan, number][];
};

const bahan = {
  katun: { nama: "Kain Katun", warna: "Putih", satuan: "meter", stokSaatIni: 40, batasMinimum: 10, hargaPerSatuan: 28000 },
  linen: { nama: "Kain Linen", warna: "Natural", satuan: "meter", stokSaatIni: 8, batasMinimum: 10, hargaPerSatuan: 65000 },
  kancing: { nama: "Kancing", warna: "Cokelat", satuan: "buah", stokSaatIni: 120, batasMinimum: 30, hargaPerSatuan: 500 },
};

const produk: ProdukContoh[] = [
  {
    slug: "kemeja-linen-natural",
    name: "Kemeja Linen Natural",
    jenis: "Kemeja",
    kelompokUkuran: "atasan",
    kategori: "pria",
    price: 185000,
    sizes: ["S", "M", "L", "XL"],
    bahan: "Linen",
    description:
      "Kemeja linen dengan jatuh kain yang ringan, nyaman dipakai seharian. Bahan menyerap keringat dan mudah dirawat.",
    kebutuhan: [["linen", 1.6], ["kancing", 8]],
  },
  {
    slug: "kemeja-polos-katun",
    name: "Kemeja Polos Katun",
    jenis: "Kemeja",
    kelompokUkuran: "atasan",
    kategori: "pria",
    price: 150000,
    sizes: ["S", "M", "L", "XL", "XXL"],
    bahan: "Katun",
    description:
      "Kemeja katun polos yang serbaguna untuk kerja dan santai. Bisa dibuat polos atau dengan saku.",
    kebutuhan: [["katun", 1.6], ["kancing", 8]],
  },
  {
    slug: "celana-chino-slim",
    name: "Celana Chino Slim",
    jenis: "Celana",
    kelompokUkuran: "celana",
    kategori: "pria",
    price: 165000,
    sizes: ["S", "M", "L", "XL"],
    bahan: "Katun twill",
    description: "Celana chino dengan potongan slim yang rapi, cocok untuk kerja maupun acara santai.",
    kebutuhan: [["kancing", 1]],
  },
  {
    slug: "setelan-formal",
    name: "Setelan Formal",
    jenis: "Setelan",
    kelompokUkuran: "setelan-celana",
    kategori: "pria",
    price: 320000,
    sizes: ["M", "L", "XL", "XXL"],
    bahan: "Katun campuran",
    description: "Setelan kemeja dan celana senada, cocok untuk wawancara, rapat, atau acara resmi.",
    kebutuhan: [["katun", 3], ["kancing", 10]],
  },
  {
    slug: "jaket-denim",
    name: "Jaket Denim",
    jenis: "Jaket",
    kelompokUkuran: "atasan",
    kategori: "pria",
    price: 220000,
    sizes: ["S", "M", "L", "XL"],
    bahan: "Denim",
    description: "Jaket denim dengan jahitan rapi dan potongan pas, teman aktivitas santai sehari-hari.",
    kebutuhan: [["kancing", 8]],
  },
  {
    slug: "celana-kulot",
    name: "Celana Kulot",
    jenis: "Celana",
    kelompokUkuran: "celana",
    kategori: "wanita",
    price: 175000,
    sizes: ["S", "M", "L"],
    bahan: "Katun",
    description:
      "Celana kulot dengan potongan lebar dan nyaman. Bisa dipadukan untuk acara kasual maupun formal.",
    kebutuhan: [["katun", 1.8], ["kancing", 1]],
  },
  {
    slug: "dress-sarimbit",
    name: "Dress Sarimbit",
    jenis: "Dress",
    kelompokUkuran: "terusan",
    kategori: "wanita",
    price: 280000,
    sizes: ["S", "M", "L"],
    bahan: "Katun",
    description:
      "Dress sarimbit dengan detail yang anggun, siap menemani acara keluarga dan pernikahan.",
    kebutuhan: [["katun", 2.5], ["kancing", 9]],
  },
  {
    slug: "seragam-sekolah-anak",
    name: "Seragam Sekolah Anak",
    jenis: "Seragam",
    kelompokUkuran: "setelan-celana",
    kategori: "anak",
    price: 125000,
    sizes: ["S", "M", "L"],
    bahan: "Katun",
    description:
      "Setelan seragam sekolah untuk anak, bahan katun yang adem dan nyaman dipakai seharian.",
    kebutuhan: [["katun", 1.4], ["kancing", 7]],
  },
  {
    slug: "celana-anak-kasual",
    name: "Celana Anak Kasual",
    jenis: "Celana",
    kelompokUkuran: "celana",
    kategori: "anak",
    price: 95000,
    sizes: ["S", "M", "L"],
    bahan: "Katun",
    description: "Celana kasual anak dengan pinggang karet yang fleksibel dan mudah dipakai.",
    kebutuhan: [["katun", 0.9]],
  },
  {
    slug: "seragam-kerja-kantor",
    name: "Seragam Kerja Kantor",
    jenis: "Seragam",
    kelompokUkuran: "atasan",
    kategori: "seragam",
    price: 135000,
    sizes: ["M", "L", "XL", "XXL"],
    bahan: "Katun",
    description:
      "Seragam kerja kemeja lengan panjang dengan potongan rapi untuk aktivitas kantor.",
    kebutuhan: [["katun", 1.6], ["kancing", 8]],
  },
  {
    slug: "seragam-pramuka",
    name: "Seragam Pramuka",
    jenis: "Seragam",
    kelompokUkuran: "setelan-celana",
    kategori: "seragam",
    price: 145000,
    sizes: ["S", "M", "L", "XL"],
    bahan: "Katun drill",
    description: "Seragam pramuka lengkap dengan bahan yang kuat dan mudah dirawat.",
    kebutuhan: [["katun", 1.8], ["kancing", 8]],
  },
];

/** Kategori, produk, dan bahan. Dipakai mode lokal dan skrip seed Sanity. */
export function buatKatalogContoh(): Dokumen[] {
  const dasar = Date.UTC(2026, 11, 1);
  return [
    ...kategori.map(([slug, title, description], urutan) => ({
      _id: `kategori-${slug}`,
      _type: "category",
      title,
      slug: { _type: "slug", current: slug },
      description,
      urutan: urutan + 1,
    })),
    ...produk.map(({ slug, kategori: k, ...p }, i) => ({
      ...p,
      kebutuhan: undefined,
      _id: `produk-${slug}`,
      _type: "product",
      // Urutan daftar di atas menjadi urutan "Terbaru" di katalog.
      _createdAt: new Date(dasar - i * 86_400_000).toISOString(),
      slug: { _type: "slug", current: slug },
      pengerjaan: "3–7 hari",
      isAvailable: true,
      category: rujuk(`kategori-${k}`),
    })),
    ...Object.entries(bahan).map(([kunci, b]) => ({
      ...b,
      _id: `privat.material.${kunci}`,
      _type: "material",
    })),
    ...produk.flatMap((p) =>
      p.kebutuhan.map(([kunci, kebutuhanPerUnit]) => ({
        _id: `privat.materialRequirement.${p.slug}-${kunci}`,
        _type: "materialRequirement",
        product: rujuk(`produk-${p.slug}`),
        material: rujuk(`privat.material.${kunci}`),
        kebutuhanPerUnit,
        satuan: bahan[kunci].satuan,
      }))
    ),
  ];
}

// ---------------------------------------------------------------------------
// Khusus mode lokal. Akun ini tidak pernah dikirim ke Sanity.
// ---------------------------------------------------------------------------

export const AKUN_CONTOH = {
  admin: { email: "admin@koesbusana.test", sandi: "admin12345" },
  pelanggan: { email: "pelanggan@koesbusana.test", sandi: "pelanggan12345" },
};

/** Format sama dengan `hashPassword` di lib/sandi.ts. */
export function hashSandi(sandi: string): string {
  const garam = randomBytes(16).toString("hex");
  const biaya = { N: 32_768, r: 8, p: 3, maxmem: 96 * 1024 * 1024 };
  return `scrypt2$${garam}$${scryptSync(sandi, garam, 64, biaya).toString("hex")}`;
}

export function idUserDari(email: string): string {
  return `privat.user.${createHash("sha256").update(email.trim().toLowerCase()).digest("hex")}`;
}

let simpanan: Dokumen[] | null = null;

export function buatDataContoh(): Dokumen[] {
  if (simpanan) return structuredClone(simpanan);
  const idPelanggan = idUserDari(AKUN_CONTOH.pelanggan.email);
  simpanan = [
    ...buatKatalogContoh(),
    {
      _id: idUserDari(AKUN_CONTOH.admin.email),
      _type: "user",
      name: "Admin Koes",
      email: AKUN_CONTOH.admin.email,
      noWhatsapp: "6281200000001",
      role: "admin",
      emailVerified: true,
      passwordHash: hashSandi(AKUN_CONTOH.admin.sandi),
    },
    {
      _id: idPelanggan,
      _type: "user",
      name: "Budi Santoso",
      email: AKUN_CONTOH.pelanggan.email,
      noWhatsapp: "6281200000002",
      role: "customer",
      emailVerified: true,
      passwordHash: hashSandi(AKUN_CONTOH.pelanggan.sandi),
    },
    {
      _id: "privat.sizeProfile.contoh-budi",
      _type: "sizeProfile",
      user: rujuk(idPelanggan),
      namaPemakai: "Budi Santoso",
      hubungan: "sendiri",
      catatan: "Agak longgar di lengan untuk kemeja linen.",
      ukuran: (
        [
          ["Lingkar dada", 98],
          ["Lingkar pinggang", 84],
          ["Lingkar pinggul", 96],
          ["Panjang lengan", 60],
        ] as const
      ).map(([namaUkuran, nilai]) => ({ _key: namaUkuran, namaUkuran, nilai, satuan: "cm" })),
    },
  ].map((d) => ({
    _createdAt: "2026-12-01T00:00:00.000Z",
    _updatedAt: "2026-12-01T00:00:00.000Z",
    _rev: "contoh",
    ...d,
  }));
  return structuredClone(simpanan);
}
