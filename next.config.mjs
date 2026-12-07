/** @type {import('next').NextConfig} */
const nextConfig = {
  // Cache Components is off on purpose: every page reads the login cookie,
  // so plain dynamic rendering is simpler and enough for this app.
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
