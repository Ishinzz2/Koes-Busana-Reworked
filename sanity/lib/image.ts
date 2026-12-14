import { createImageUrlBuilder } from "@sanity/image-url";
import { dataset, projectId } from "./konfigurasi";

const builder = createImageUrlBuilder({ projectId: projectId || "lokal", dataset });

export function urlFor(source: Parameters<typeof builder.image>[0]) {
  return builder.image(source);
}
