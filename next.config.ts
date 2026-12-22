import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // mammoth is a CommonJS Node package; load it natively instead of bundling.
  serverExternalPackages: ["mammoth"],
};

export default nextConfig;
