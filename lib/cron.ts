import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

const ringkas = (s: string) => createHash("sha256").update(s).digest();

/** Cocokkan header `Authorization: Bearer <CRON_SECRET>` dalam waktu tetap. */
export function cronSah(request: Request): boolean {
  const rahasia = process.env.CRON_SECRET?.trim();
  const header = request.headers.get("authorization");
  if (!rahasia || !header) return false;
  return timingSafeEqual(ringkas(header), ringkas(`Bearer ${rahasia}`));
}
