import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep pdf-parse and mammoth running as native Node.js modules (Next.js 15+)
  serverExternalPackages: ["pdf-parse", "mammoth"],
};

export default nextConfig;
