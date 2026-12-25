import Link from "next/link";

export function Logo({ href = "/", nama = "Koes Busana", sub = "Penjahit" }) {
  return (
    <Link href={href} className="block shrink-0 whitespace-nowrap uppercase" aria-label={`${nama}, beranda`}>
      <span className="block font-serif text-base leading-5 font-semibold tracking-[0.12em]">
        {nama}
      </span>
      <span className="block text-[0.6875rem] leading-4 tracking-[0.24em] text-muted">{sub}</span>
    </Link>
  );
}
