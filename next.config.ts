import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Required for Docker: produces .next/standalone (minimal server + deps)
  output: "standalone",
};

export default nextConfig;
