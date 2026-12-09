/** @type {import('next').NextConfig} */
const nextConfig = {
  // Cache Components is off on purpose: every page reads the login cookie,
  // so plain dynamic rendering is simpler and enough for this app.
  experimental: {
    // Profile photos are sent through Server Actions (photo limit is 2 MB).
    serverActions: { bodySizeLimit: "3mb" },
  },
  // web-push is loaded by Node itself, not bundled (it is a CommonJS package).
  serverExternalPackages: ["web-push"],
  // The service worker must never be served from a stale cache.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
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
