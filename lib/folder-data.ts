import "server-only";
import path from "node:path";

/** Folder data mode lokal. Bisa dipindah lewat KOES_FOLDER_DATA (dipakai tes). */
export const folderData = () =>
  process.env.KOES_FOLDER_DATA ?? path.join(/* turbopackIgnore: true */ process.cwd(), ".data");
