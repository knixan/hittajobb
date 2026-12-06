import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // CV-analysen är en flik under Sökprofiler.
  async redirects() {
    return [
      { source: "/cv", destination: "/profiles?tab=cv", permanent: true },
    ];
  },
  experimental: {
    serverActions: {
      // CV files may be 5 MB. Leave room for multipart request metadata.
      bodySizeLimit: "6mb",
    },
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
