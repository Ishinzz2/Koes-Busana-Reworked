import "server-only";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { evaluate, parse } from "groq-js";
import { buatDataContoh } from "@/data/contoh";
import { folderData } from "@/lib/folder-data";

/**
 * Pengganti klien Sanity untuk mode lokal.
 *
 * Kueri tetap GROQ (dievaluasi `groq-js`), sehingga kode aplikasi sama persis
 * dengan mode Sanity. Semua mutasi membaca dan menulis berkas secara sinkron,
 * jadi satu proses tidak pernah saling menimpa. Hanya untuk pengembangan.
 */

type Dokumen = { _id: string; _type: string; _rev?: string; [kunci: string]: unknown };
type DokumenBaru = { _id?: string; _type: string; [kunci: string]: unknown };

const berkasData = () => path.join(folderData(), "koes-busana.json");

function baca(): Dokumen[] {
  if (!existsSync(berkasData())) return buatDataContoh() as Dokumen[];
  return JSON.parse(readFileSync(berkasData(), "utf8")) as Dokumen[];
}

function tulis(dokumen: Dokumen[]) {
  if (process.env.VERCEL) {
    throw new Error("Mode lokal tidak bisa menyimpan data di Vercel. Isi konfigurasi Sanity.");
  }
  mkdirSync(folderData(), { recursive: true });
  const sementara = `${berkasData()}.${randomUUID()}.tmp`;
  writeFileSync(sementara, JSON.stringify(dokumen, null, 2));
  renameSync(sementara, berkasData());
}

function dokumenLengkap(masukan: DokumenBaru): Dokumen {
  const sekarang = new Date().toISOString();
  const bersih = JSON.parse(JSON.stringify(masukan)) as DokumenBaru;
  return {
    _createdAt: sekarang,
    ...bersih,
    _id: bersih._id ?? randomUUID(),
    _rev: randomUUID(),
    _updatedAt: sekarang,
  };
}

class PatchLokal {
  private langkah: ((d: Dokumen) => void)[] = [];

  constructor(readonly id: string) {}

  set(nilai: Record<string, unknown>) {
    this.langkah.push((d) => void Object.assign(d, JSON.parse(JSON.stringify(nilai))));
    return this;
  }

  setIfMissing(nilai: Record<string, unknown>) {
    this.langkah.push((d) => {
      for (const [k, v] of Object.entries(nilai)) d[k] ??= v;
    });
    return this;
  }

  unset(kunci: string[]) {
    this.langkah.push((d) => {
      for (const k of kunci) delete d[k];
    });
    return this;
  }

  inc(nilai: Record<string, number>) {
    this.langkah.push((d) => {
      for (const [k, v] of Object.entries(nilai)) d[k] = Number(d[k] ?? 0) + v;
    });
    return this;
  }

  dec(nilai: Record<string, number>) {
    return this.inc(Object.fromEntries(Object.entries(nilai).map(([k, v]) => [k, -v])));
  }

  ifRevisionId(rev: string) {
    this.langkah.push((d) => {
      if (d._rev !== rev) throw new Error(`Konflik revisi pada ${this.id}`);
    });
    return this;
  }

  terapkan(semua: Dokumen[]): Dokumen {
    const i = semua.findIndex((d) => d._id === this.id);
    if (i < 0) throw new Error(`Dokumen ${this.id} tidak ditemukan`);
    const salinan = structuredClone(semua[i]);
    for (const jalankan of this.langkah) jalankan(salinan);
    salinan._rev = randomUUID();
    salinan._updatedAt = new Date().toISOString();
    semua[i] = salinan;
    return salinan;
  }

  async commit(): Promise<Dokumen> {
    const semua = baca();
    const hasil = this.terapkan(semua);
    tulis(semua);
    return hasil;
  }
}

class TransaksiLokal {
  private langkah: ((semua: Dokumen[]) => void)[] = [];

  create(dokumen: DokumenBaru) {
    this.langkah.push((semua) => {
      if (dokumen._id && semua.some((d) => d._id === dokumen._id)) {
        throw new Error(`Dokumen ${dokumen._id} sudah ada`);
      }
      semua.push(dokumenLengkap(dokumen));
    });
    return this;
  }

  createOrReplace(dokumen: DokumenBaru) {
    this.langkah.push((semua) => {
      const i = semua.findIndex((d) => d._id === dokumen._id);
      if (i >= 0) semua[i] = dokumenLengkap(dokumen);
      else semua.push(dokumenLengkap(dokumen));
    });
    return this;
  }

  patch(id: string, susun: (p: PatchLokal) => PatchLokal) {
    this.langkah.push((semua) => void susun(new PatchLokal(id)).terapkan(semua));
    return this;
  }

  delete(id: string) {
    this.langkah.push((semua) => {
      const i = semua.findIndex((d) => d._id === id);
      if (i >= 0) semua.splice(i, 1);
    });
    return this;
  }

  async commit() {
    const semua = baca();
    for (const jalankan of this.langkah) jalankan(semua);
    tulis(semua);
  }
}

export const klienLokal = {
  async fetch(kueri: string, params: Record<string, unknown> = {}) {
    const hasil = await evaluate(parse(kueri, { params }), { dataset: baca(), params });
    return hasil.get();
  },
  async getDocument(id: string) {
    return baca().find((d) => d._id === id) ?? null;
  },
  async create(dokumen: DokumenBaru) {
    const semua = baca();
    if (dokumen._id && semua.some((d) => d._id === dokumen._id)) {
      throw new Error(`Dokumen ${dokumen._id} sudah ada`);
    }
    const baru = dokumenLengkap(dokumen);
    tulis([...semua, baru]);
    return baru;
  },
  async createIfNotExists(dokumen: DokumenBaru) {
    const ada = baca().find((d) => d._id === dokumen._id);
    return ada ?? klienLokal.create(dokumen);
  },
  patch: (id: string) => new PatchLokal(id),
  transaction: () => new TransaksiLokal(),
};
