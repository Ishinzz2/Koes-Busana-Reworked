// Logging terstruktur (JSON satu baris) tanpa data sensitif.
// Jangan pernah menaruh token, kata sandi, atau nomor pelanggan utuh di sini.

type Level = "info" | "warn" | "error";

const kunciTerlarang = /token|password|sandi|secret|authorization|cookie/i;

function saring(konteks?: Record<string, unknown>) {
  if (!konteks) return undefined;
  const aman: Record<string, unknown> = {};
  for (const [kunci, nilai] of Object.entries(konteks)) {
    if (kunciTerlarang.test(kunci)) {
      aman[kunci] = "[disembunyikan]";
      continue;
    }
    aman[kunci] = nilai;
  }
  return aman;
}

export function log(
  level: Level,
  pesan: string,
  konteks?: Record<string, unknown>
) {
  const entri = {
    waktu: new Date().toISOString(),
    level,
    pesan,
    ...saring(konteks),
  };
  const baris = JSON.stringify(entri);
  if (level === "error") console.error(baris);
  else if (level === "warn") console.warn(baris);
  else console.log(baris);
}

export const logger = {
  info: (pesan: string, konteks?: Record<string, unknown>) =>
    log("info", pesan, konteks),
  warn: (pesan: string, konteks?: Record<string, unknown>) =>
    log("warn", pesan, konteks),
  error: (pesan: string, konteks?: Record<string, unknown>) =>
    log("error", pesan, konteks),
};