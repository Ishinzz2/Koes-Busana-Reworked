import { redirect } from "next/navigation";
import { NextStudio } from "next-sanity/studio";
import { modeLokal } from "@/sanity/lib/konfigurasi";
import config from "../../../sanity.config";

export const dynamic = "force-static";
export { metadata, viewport } from "next-sanity/studio";

export default function StudioPage() {
  // Studio butuh project Sanity; mode lokal tidak punya.
  if (modeLokal) redirect("/admin");
  return <NextStudio config={config} />;
}
