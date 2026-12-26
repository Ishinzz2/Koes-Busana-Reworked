import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, expect, it } from "vitest";
import { buatDataContoh } from "@/data/contoh";
import { ambilLatarBeranda } from "@/lib/beranda";

const folder = mkdtempSync(path.join(tmpdir(), "koes-"));
process.env.KOES_FOLDER_DATA = folder;
afterAll(() => rmSync(folder, { recursive: true, force: true }));

it("memakai foto bawaan sampai video dan gambar diisi di Studio", async () => {
  expect(await ambilLatarBeranda()).toMatchObject({ gambar: "/img/hero-home.webp", video: null });

  const beranda = {
    _id: "beranda",
    _type: "beranda",
    video: { asset: { _type: "reference", _ref: "file-a" } },
    gambar: { asset: { _ref: "image-abc123-2000x1000-jpg" }, hotspot: { x: 0.7, y: 0.4 } },
  };
  const berkas = { _id: "file-a", _type: "sanity.fileAsset", url: "https://cdn.sanity.io/files/a.mp4" };
  writeFileSync(path.join(folder, "koes-busana.json"), JSON.stringify([...buatDataContoh(), beranda, berkas]));

  const latar = await ambilLatarBeranda();
  expect(latar).toMatchObject({ video: berkas.url, videoPonsel: null, fokus: "70% 40%" });
  expect(latar.gambar).toContain("abc123-2000x1000.jpg");
});
