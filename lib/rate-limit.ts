// Rate limit dengan dua backend:
//   1. Upstash Redis REST (produksi, terdistribusi lintas instance)
//   2. in-memory sliding window (fallback lokal/test)
//
// Pemilihan otomatis: bila UPSTASH_REDIS_REST_URL dan
// UPSTASH_REDIS_REST_TOKEN diisi, dipakai Redis. Bila tidak, dipakai memori
// proses — batas efektif = batas x jumlah instance, jadi Redis wajib untuk
// deployment multi-instance.
//
// API bersifat async (cekRateLimit) supaya kedua backend punya bentuk sama.

type Bucket = { jumlah: number; resetPada: number };

const store = new Map<string, Bucket>();
const MAKS_ENTRI = 10_000;

export type HasilRateLimit = {
  boleh: boolean;
  sisa: number;
  resetDetik: number;
  backend: "redis" | "memory";
};

function urlRedis(): string | null {
  const u = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const t = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  return u && t ? u.replace(/\/$/, "") : null;
}

export function rateLimitTerdistribusi(): boolean {
  return urlRedis() !== null;
}

async function redisPerintah(perintah: (string | number)[]): Promise<unknown> {
  const base = urlRedis();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!base || !token) throw new Error("Upstash belum dikonfigurasi");
  const res = await fetch(base, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(perintah),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
  const data = (await res.json()) as { result?: unknown; error?: string };
  if (data.error) throw new Error(data.error);
  return data.result;
}

function bersihkan(sekarang: number) {
  if (store.size <= MAKS_ENTRI) return;
  for (const [kunci, bucket] of store) {
    if (bucket.resetPada <= sekarang) store.delete(kunci);
  }
  // Kalau masih penuh, buang entri tertua (Map menjaga urutan sisip).
  if (store.size > MAKS_ENTRI) {
    const kelebihan = store.size - MAKS_ENTRI;
    let i = 0;
    for (const kunci of store.keys()) {
      store.delete(kunci);
      if (++i >= kelebihan) break;
    }
  }
}

function cekMemori(kunci: string, batas: number, jendelaMs: number): HasilRateLimit {
  const sekarang = Date.now();
  bersihkan(sekarang);

  const bucket = store.get(kunci);
  if (!bucket || bucket.resetPada <= sekarang) {
    store.set(kunci, { jumlah: 1, resetPada: sekarang + jendelaMs });
    return {
      boleh: true,
      sisa: batas - 1,
      resetDetik: Math.ceil(jendelaMs / 1000),
      backend: "memory",
    };
  }

  if (bucket.jumlah >= batas) {
    return {
      boleh: false,
      sisa: 0,
      resetDetik: Math.max(1, Math.ceil((bucket.resetPada - sekarang) / 1000)),
      backend: "memory",
    };
  }

  bucket.jumlah += 1;
  return {
    boleh: true,
    sisa: batas - bucket.jumlah,
    resetDetik: Math.max(1, Math.ceil((bucket.resetPada - sekarang) / 1000)),
    backend: "memory",
  };
}

/**
 * Hitung satu permintaan. Redis memakai INCR + PEXPIRE dalam satu pipeline
 * (satu round-trip) sehingga hitungan konsisten di semua instance.
 * Bila Redis gagal (jaringan/konfigurasi), fallback ke memori agar aplikasi
 * tidak mati total — kegagalan dicatat oleh pemanggil lewat `backend`.
 */
export async function cekRateLimit(
  kunci: string,
  batas: number,
  jendelaMs: number
): Promise<HasilRateLimit> {
  if (rateLimitTerdistribusi()) {
    try {
      const redisKey = `rl:${kunci}`;
      const hasil = (await redisPerintah([
        "EVAL",
        "local c = redis.call('INCR', KEYS[1])\n" +
          "if c == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end\n" +
          "local t = redis.call('PTTL', KEYS[1])\n" +
          "return {c, t}",
        "1",
        redisKey,
        String(jendelaMs),
      ])) as [number, number];
      const jumlah = Number(hasil?.[0] ?? 1);
      const ttl = Number(hasil?.[1] ?? jendelaMs);
      if (jumlah > batas) {
        return {
          boleh: false,
          sisa: 0,
          resetDetik: Math.max(1, Math.ceil(ttl / 1000)),
          backend: "redis",
        };
      }
      return {
        boleh: true,
        sisa: Math.max(0, batas - jumlah),
        resetDetik: Math.max(1, Math.ceil(ttl / 1000)),
        backend: "redis",
      };
    } catch {
      // Redis tidak tersedia: jangan blokir pengguna sah.
    }
  }
  return cekMemori(kunci, batas, jendelaMs);
}

// IP klien dari header proxy. Di Vercel `x-forwarded-for` diisi platform.
export function ambilIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const pertama = xff.split(",")[0]?.trim();
    if (pertama) return pertama;
  }
  return request.headers.get("x-real-ip")?.trim() || "tidak-diketahui";
}

export function kunciRateLimit(
  request: Request,
  aksi: string,
  tambahan?: string
): string {
  const ip = ambilIp(request);
  return tambahan ? `${aksi}:${ip}:${tambahan}` : `${aksi}:${ip}`;
}

/** Reset penyimpanan memori — hanya untuk pengujian. */
export function resetRateLimitMemori() {
  store.clear();
}
