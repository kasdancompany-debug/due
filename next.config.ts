import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      /** Allow PDF / Word uploads (10 MB cap enforced in app + storage bucket). */
      bodySizeLimit: "12mb",
    },
  },
};

export default nextConfig;
