import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { ambilSemuaProduk } from "@/lib/katalog";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const statis: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/katalog`, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/desain-custom`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/layanan`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/panduan-ukuran`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/tentang`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/lokasi`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${siteUrl}/syarat`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/privasi`, changeFrequency: "yearly", priority: 0.2 },
  ];

  const produk = (await ambilSemuaProduk()).map((p) => ({
    url: `${siteUrl}/katalog/${p.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [...statis, ...produk];
}
