import type { NextConfig } from "next";

// Cache Components is off: this is an internal app where every page reads the
// session, so pages render per request.
const nextConfig: NextConfig = {
  // Files for the two AI check pages go through a server action. Dossier files go straight to storage.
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
