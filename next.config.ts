import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Auth-gated dashboard — every route reads cookies and is dynamic.
  cacheComponents: false,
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
