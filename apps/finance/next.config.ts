import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@maharaja/api",
    "@maharaja/auth",
    "@maharaja/design-system",
    "@maharaja/types",
    "@maharaja/ui",
    "@maharaja/utils"
  ]
};

export default nextConfig;
