import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  // Static export untuk GitHub Pages
  output: "export",
  basePath,
  // GitHub Pages hanya menyajikan folder; trailing slash menghasilkan
  // kasir/index.html sehingga URL langsung tidak 404
  trailingSlash: true,
  images: { unoptimized: true },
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
