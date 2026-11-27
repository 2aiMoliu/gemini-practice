import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Dev only. The header keeps its top-right corner free, so the indicator
  // covers no control. The default (bottom-left) sat on top of the composer.
  devIndicators: {
    position: "top-right",
  },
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
