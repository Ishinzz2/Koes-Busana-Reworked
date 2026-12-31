import type { Instrumentation } from "next";

/** Galat yang tidak tertangkap di halaman atau rute dikabarkan ke admin. */
export const onRequestError: Instrumentation.onRequestError = async (galat, _permintaan, konteks) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { laporkanGalat } = await import("@/lib/lapor-galat");
  await laporkanGalat(konteks.routePath, galat);
};
