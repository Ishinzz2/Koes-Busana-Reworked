import type { NextConfig } from "next";

const project = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim();
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || "production";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  agentRules: false,
  images: {
    // Hanya foto dari database toko ini, supaya pengolah gambar tidak dipakai orang lain.
    remotePatterns: project
      ? [{ protocol: "https", hostname: "cdn.sanity.io", pathname: `/images/${project}/${dataset}/**` }]
      : [],
  },
  experimental: { agentUpgrade: false },
};

export default nextConfig;
