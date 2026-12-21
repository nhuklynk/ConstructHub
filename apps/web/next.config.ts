import type { NextConfig } from "next";

// Cache Components is off: this is an internal app where every page reads the
// session, so pages render per request.
const nextConfig: NextConfig = {
  // Dossier uploads go through a server action; the API caps each file at 50 MB.
  experimental: { serverActions: { bodySizeLimit: "100mb" } },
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
