
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hide Next.js development indicator
  devIndicators: false,

  cacheComponents: true,
  partialPrefetching: true,

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
