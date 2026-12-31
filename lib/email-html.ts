import { siteName, siteUrl } from "@/lib/site";

const lolos = (t: string) =>
  t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Tampilan HTML dari isi email biasa. Baris "Label: https://situs-kita/..." menjadi
 * tombol. Tautan ke situs lain dibiarkan sebagai teks, karena isi email bisa memuat
 * nama atau catatan yang diketik orang.
 */
export function htmlDariTeks(teks: string): string {
  const baris = teks.split("\n").map((b) => {
    if (!b.trim()) return "";
    const cocok = /^([^:]{1,60}): (https?:\/\/\S+)$/.exec(b.trim());
    if (cocok?.[2].startsWith(`${siteUrl}/`)) {
      const [label, url] = [lolos(cocok[1]), lolos(cocok[2])];
      return (
        `<p style="margin:24px 0 12px"><a href="${url}" style="display:inline-block;background:#26261f;color:#ffffff;` +
        `padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:600">${label}</a></p>` +
        `<p style="margin:0 0 20px;font-size:12px;color:#6b6a62;word-break:break-all">Bila tombol tidak bisa dibuka, salin alamat ini: ${url}</p>`
      );
    }
    return `<p style="margin:0 0 12px">${lolos(b)}</p>`;
  });
  return (
    `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>` +
    `<body style="margin:0;background:#f6f5f0;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#26261f">` +
    `<div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e4e2d8;border-radius:10px;padding:28px">` +
    `<p style="margin:0 0 20px;font-family:Georgia,serif;font-size:20px;font-weight:700">${siteName}</p>${baris.join("")}</div>` +
    `<p style="max-width:520px;margin:16px auto 0;font-size:12px;color:#6b6a62;text-align:center">Email otomatis dari ${lolos(siteUrl.replace(/^https?:\/\//, ""))}</p>` +
    `</body></html>`
  );
}
