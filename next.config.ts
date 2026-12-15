import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // the profile photo goes up through a form, and the default 1 MB is smaller than a phone photo
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } } },
};

export default nextConfig;
