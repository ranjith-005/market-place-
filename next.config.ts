import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // project saves can carry up to five resized images
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
};

export default nextConfig;
