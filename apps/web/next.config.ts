import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/menu", destination: "/#menu", permanent: false }];
  },
};

export default nextConfig;