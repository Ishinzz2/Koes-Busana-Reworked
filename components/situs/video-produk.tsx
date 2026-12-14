import type { Produk } from "@/lib/katalog";

/** Video tanpa suara dengan kontrol bawaan browser dan teks terjemahan. */
export function VideoProduk({
  video,
  poster,
  nama,
  className,
}: {
  video: NonNullable<Produk["video"]>;
  poster?: string;
  nama: string;
  className?: string;
}) {
  return (
    <video
      controls
      muted
      playsInline
      preload="none"
      poster={poster}
      aria-label={`Video ${nama}`}
      className={className}
      crossOrigin={video.teks ? "anonymous" : undefined}
    >
      <source src={video.url} />
      {video.teks && <track kind="captions" srcLang="id" label="Indonesia" src={video.teks} default />}
    </video>
  );
}
