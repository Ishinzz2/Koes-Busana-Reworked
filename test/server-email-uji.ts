import { createServer } from "node:net";
import type { AddressInfo } from "node:net";

/** Server SMTP kecil di komputer sendiri. Menyimpan email yang diterima. */
export async function bukaServerEmail(opsi: { sandi?: string; tolakPenerima?: string } = {}) {
  const pesan: { ke: string; isi: string }[] = [];
  const server = createServer((s) => {
    let sisa = "";
    let ke = "";
    let data: string[] | null = null;
    s.on("error", () => {});
    s.write("220 uji\r\n");
    s.on("data", (potongan) => {
      sisa += potongan.toString("utf8");
      for (let i = sisa.indexOf("\r\n"); i >= 0; i = sisa.indexOf("\r\n")) {
        const b = sisa.slice(0, i);
        sisa = sisa.slice(i + 2);
        if (data) {
          if (b !== ".") {
            data.push(b);
            continue;
          }
          pesan.push({ ke, isi: data.join("\r\n") });
          data = null;
          s.write("250 ok\r\n");
        } else if (/^EHLO/i.test(b)) s.write("250-uji\r\n250 AUTH PLAIN\r\n");
        else if (/^AUTH PLAIN/i.test(b)) {
          const sandi = Buffer.from(b.split(" ")[2] ?? "", "base64").toString().split("\0")[2];
          s.write(!opsi.sandi || sandi === opsi.sandi ? "235 ok\r\n" : "535 5.7.8 ditolak\r\n");
        } else if (/^RCPT/i.test(b)) {
          ke = /<(.*)>/.exec(b)?.[1] ?? "";
          s.write(ke === opsi.tolakPenerima ? "550 5.1.1 tidak ada\r\n" : "250 ok\r\n");
        } else if (/^DATA/i.test(b)) {
          data = [];
          s.write("354 lanjut\r\n");
        } else if (/^QUIT/i.test(b)) s.end("221 dadah\r\n");
        else s.write("250 ok\r\n");
      }
    });
  });
  await new Promise<void>((siap) => server.listen(0, "127.0.0.1", siap));
  return { pesan, port: (server.address() as AddressInfo).port, tutup: () => server.close() };
}
