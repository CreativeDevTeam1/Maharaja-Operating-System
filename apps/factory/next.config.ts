import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@maharaja/api",
    "@maharaja/auth",
    "@maharaja/design-system",
    "@maharaja/types",
    "@maharaja/ui",
    "@maharaja/utils"
  ],
  // Next 16 builds with Turbopack by default and rejects a webpack config without this.
  turbopack: {},
  webpack: (config, { dev }) => {
    // Dev-only compile cache; disabled because it grows unbounded over long
    // sessions with no built-in pruning.
    if (dev) config.cache = false;
    return config;
  }
};

export default nextConfig;
