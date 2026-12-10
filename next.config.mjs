/** @type {import('next').NextConfig} */
const nextConfig = {
  // `npm run dev` opened from a phone on the same Wi-Fi (e.g. http://192.168.0.10:3000):
  // without this, Next.js blocks its own scripts for that address, the page never
  // becomes interactive, and every button reloads the whole page (jumping to the top).
  // Only private home/office network addresses are allowed; production is not affected.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
  // Cache Components is off on purpose: every page reads the login cookie,
  // so plain dynamic rendering is simpler and enough for this app.
  experimental: {
    // Photos (2 MB) and homework files (5 MB) are sent through Server Actions.
    serverActions: { bodySizeLimit: "6mb" },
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
