import type { NextConfig } from "next";

const securityHeaders = {
  // no other site may show ours in a frame; the older header says the same to old browsers
  "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  // the class room needs the first three
  "Permissions-Policy": "camera=(self), microphone=(self), display-capture=(self), geolocation=()",
};

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{ source: "/(.*)", headers: Object.entries(securityHeaders).map(([key, value]) => ({ key, value })) }],
  // the profile photo goes up through a form, and the default 1 MB is smaller than a phone photo
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } } },
};

export default nextConfig;
